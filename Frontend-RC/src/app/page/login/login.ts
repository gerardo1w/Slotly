import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { HttpClient } from '@angular/common/http';
import { apiUserRegister, apiPitchGetAll } from '../../api/api';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    InputTextModule,
    ButtonModule
  ],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent implements OnInit {
  isLogin = true;
  showPassword = false;
  email = '';
  password = '';
  confirmPassword = '';
  showConfirmPassword = false;
  name = '';
  role: 'client' | 'owner' = 'client';

  // Owner complex register data
  complexName = '';
  complexAddress = '';
  complexDistrict = '';
  complexPhone = '';

  errorMessage = '';
  successMessage = '';

  // Sport pitch counts loaded from API
  pitchCountFutbol = 0;
  pitchCountVoley = 0;
  pitchCountBasquet = 0;

  districts = ['Abancay', 'Tamburco'];

  constructor(
    private readonly authService: AuthService,
    private readonly http: HttpClient,
    private readonly router: Router
  ) {}

  ngOnInit() {
    if (this.authService.isLoggedIn()) {
      this.redirectUser();
    }
    this.loadSportStats();
  }

  loadSportStats() {
    apiPitchGetAll(this.http).subscribe({
      next: (pitches) => {
        this.pitchCountFutbol = pitches.filter(p => this.normalizeString(p.sport) === 'futbol').length;
        this.pitchCountVoley = pitches.filter(p => this.normalizeString(p.sport) === 'voley').length;
        this.pitchCountBasquet = pitches.filter(p => this.normalizeString(p.sport) === 'basquet').length;
      },
      error: () => { /* silently ignore if API unreachable */ }
    });
  }

  private normalizeString(str: string | undefined): string {
    if (!str) return '';
    return str.normalize('NFD').replaceAll(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  toggleTab() {
    this.isLogin = !this.isLogin;
    this.errorMessage = '';
    this.successMessage = '';
    this.confirmPassword = '';
  }

  onSubmit() {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.isLogin) {
      this.submitLogin();
      return;
    }
    this.submitRegistration();
  }

  private submitLogin() {
    if (!this.email || !this.password) {
      this.errorMessage = 'Por favor complete todos los campos.';
      return;
    }

    this.authService.login(this.email, this.password).subscribe({
      next: () => {
        this.redirectUser();
      },
      error: (err) => {
        this.errorMessage = this.extractErrorMessage(err) || 'Credenciales incorrectas.';
      }
    });
  }

  private validateRegistration(): string {
    if (!this.email || !this.password || !this.name || !this.confirmPassword) {
      return 'Por favor complete los campos obligatorios.';
    }
    if (this.password !== this.confirmPassword) {
      return 'Las contraseñas no coinciden.';
    }
    const nameRegex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
    if (this.name.length < 3 || this.name.length > 50 || !nameRegex.test(this.name)) {
      return 'El nombre debe tener entre 3 y 50 caracteres y solo contener letras.';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(this.email)) {
      return 'Por favor ingrese un correo electrónico válido.';
    }
    const passwordRegex = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}$/;
    if (!passwordRegex.test(this.password)) {
      return 'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número.';
    }
    return this.role === 'owner' ? this.validateOwnerComplex() : '';
  }

  private validateOwnerComplex(): string {
    if (!this.complexName || !this.complexAddress || !this.complexDistrict || !this.complexPhone) {
      return 'Por favor complete los datos de su complejo deportivo.';
    }
    if (this.complexName.length < 3 || this.complexName.length > 100) {
      return 'El nombre del complejo debe tener entre 3 y 100 caracteres.';
    }
    const phoneRegex = /^9\d{8}$/;
    if (!phoneRegex.test(this.complexPhone)) {
      return 'El teléfono debe empezar con 9 y contener exactamente 9 dígitos.';
    }
    return '';
  }

  private submitRegistration() {
    const validationError = this.validateRegistration();
    if (validationError) {
      this.errorMessage = validationError;
      return;
    }

    const body = {
      name: this.name,
      email: this.email,
      password: this.password,
      role: this.role,
      complexData: this.role === 'owner' ? {
        name: this.complexName,
        address: this.complexAddress,
        district: this.complexDistrict,
        phone: this.complexPhone
      } : undefined
    };

    apiUserRegister(this.http, body).subscribe({
      next: (user) => {
        const listMsg = (user as any)?.listMessage;
        this.successMessage = listMsg?.length
          ? listMsg.join('; ')
          : 'Registro exitoso. ¡Inicie sesión!';
        setTimeout(() => {
          this.isLogin = true;
          this.email = user.email;
          this.password = '';
          this.confirmPassword = '';
          this.errorMessage = '';
          this.successMessage = '';
        }, 2000);
      },
      error: (err) => {
        this.errorMessage = this.extractRegisterError(err);
      }
    });
  }

  private extractRegisterError(err: any): string {
    const errPayload = err?.error;
    if (Array.isArray(errPayload?.listMessage)) {
      return errPayload.listMessage.join('; ');
    }
    if (typeof errPayload === 'string') {
      return errPayload;
    }
    if (errPayload?.message) {
      return errPayload.message;
    }
    return 'Error al registrar usuario.';
  }

  private redirectUser() {
    const user = this.authService.getUserProfile();
    if (!user) return;

    const routesByRole: Record<string, string> = {
      client: '/complex',
      owner: '/owner',
      admin: '/admin'
    };
    const target = routesByRole[user.role];
    if (target) {
      this.router.navigate([target]);
    }
  }

  private extractErrorMessage(err: any): string {
    if (!err) return '';
    if (typeof err === 'string') return err;

    const errPayload = err.error;
    if (typeof errPayload === 'string') return errPayload;
    if (Array.isArray(errPayload?.listMessage)) return errPayload.listMessage.join('; ');
    if (typeof errPayload?.message === 'string') return errPayload.message;
    if (typeof errPayload === 'object' && errPayload !== null) return JSON.stringify(errPayload);
    if (Array.isArray(err.listMessage)) return err.listMessage.join('; ');
    return err.message || '';
  }
}
