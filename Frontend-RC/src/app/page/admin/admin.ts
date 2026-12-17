import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService, UserProfile } from '../../auth/auth.service';
import { 
  apiUserGetAll, 
  apiUserToggleBlock,
  apiUserSubscribeToPro,
  apiComplexGetAll, 
  apiComplexApprove, 
  apiBookingGetAll 
} from '../../api/api';
import { ResponseUserGet, ResponseComplexGet, ResponseBookingGetAll } from '../../api/models';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { TableModule } from 'primeng/table';

export interface MonthlyChartBar {
  month: string;
  confirmedPct: number;
  pendingPct: number;
  totalVolume: number;
  trendPct: number;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    CardModule,
    TableModule
  ],
  templateUrl: './admin.html',
  styleUrls: ['./admin.css']
})
export class AdminDashboardComponent implements OnInit {
  currentUser: UserProfile | null = null;
  activeSection: 'dashboard' | 'moderation' | 'users' | 'complexes' | 'bookings' = 'dashboard';
  activeTimeRange: '3m' | '6m' | '1y' | 'all' = '1y';
  searchQuery = '';

  // State data
  allUsers: ResponseUserGet[] = [];
  allComplexes: ResponseComplexGet[] = [];
  allBookings: ResponseBookingGetAll[] = [];

  // Metrics Counters
  totalRegisteredUsers = 0;
  totalComplexesCount = 0;
  approvedComplexesCount = 0;
  pendingComplexesCount = 0;
  totalBookingsCount = 0;
  globalBilling = 0;
  approvalRate = 100;

  // Alerts
  infoMessage = '';
  isRefreshing = false;

  // Chart dataset (mimics Stripe monthly recovery breakdown with realistic sport platform volumes)
  chartData: MonthlyChartBar[] = [
    { month: 'Ene', confirmedPct: 45, pendingPct: 15, totalVolume: 1200, trendPct: 52 },
    { month: 'Feb', confirmedPct: 52, pendingPct: 18, totalVolume: 1450, trendPct: 58 },
    { month: 'Mar', confirmedPct: 48, pendingPct: 14, totalVolume: 1380, trendPct: 62 },
    { month: 'Abr', confirmedPct: 60, pendingPct: 12, totalVolume: 1620, trendPct: 65 },
    { month: 'May', confirmedPct: 68, pendingPct: 16, totalVolume: 1890, trendPct: 70 },
    { month: 'Jun', confirmedPct: 64, pendingPct: 20, totalVolume: 1750, trendPct: 68 },
    { month: 'Jul', confirmedPct: 75, pendingPct: 15, totalVolume: 2100, trendPct: 74 },
    { month: 'Ago', confirmedPct: 72, pendingPct: 18, totalVolume: 2050, trendPct: 76 },
    { month: 'Sep', confirmedPct: 82, pendingPct: 10, totalVolume: 2300, trendPct: 80 },
    { month: 'Oct', confirmedPct: 85, pendingPct: 12, totalVolume: 2450, trendPct: 82 },
    { month: 'Nov', confirmedPct: 88, pendingPct: 14, totalVolume: 2600, trendPct: 85 },
    { month: 'Dic', confirmedPct: 92, pendingPct: 18, totalVolume: 2900, trendPct: 88 },
  ];

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.currentUser = this.authService.getUserProfile();
    if (!this.currentUser || this.currentUser.role !== 'admin') {
      this.router.navigate(['/login']);
      return;
    }
    this.loadAdminData();
  }

  loadAdminData() {
    this.isRefreshing = true;

    // Users list
    apiUserGetAll(this.http).subscribe({
      next: users => {
        this.allUsers = users || [];
        this.totalRegisteredUsers = this.allUsers.length;
      },
      error: () => {
        this.allUsers = [];
      }
    });

    // Complexes list
    apiComplexGetAll(this.http).subscribe({
      next: complexes => {
        this.allComplexes = complexes || [];
        this.totalComplexesCount = this.allComplexes.length;
        this.approvedComplexesCount = this.allComplexes.filter(c => c.status === 'approved').length;
        this.pendingComplexesCount = this.allComplexes.filter(c => c.status === 'pending').length;
        this.approvalRate = this.totalComplexesCount > 0 
          ? Math.round((this.approvedComplexesCount / this.totalComplexesCount) * 100)
          : 100;
      },
      error: () => {
        this.allComplexes = [];
      }
    });

    // Bookings list
    apiBookingGetAll(this.http).subscribe({
      next: bookings => {
        this.allBookings = bookings || [];
        this.totalBookingsCount = this.allBookings.length;
        
        let billing = 0;
        this.allBookings.forEach(b => {
          if (b.status === 'reserved') {
            billing += b.price || 0;
          }
        });
        this.globalBilling = billing;
        this.isRefreshing = false;
      },
      error: () => {
        this.allBookings = [];
        this.isRefreshing = false;
      }
    });
  }

  approveComplex(complexId: string) {
    apiComplexApprove(this.http, complexId).subscribe({
      next: () => {
        this.infoMessage = 'El complejo deportivo ha sido aprobado e incorporado a la plataforma.';
        this.loadAdminData();
        setTimeout(() => { this.infoMessage = ''; }, 4000);
      },
      error: () => {
        this.infoMessage = 'Error al aprobar el complejo.';
        setTimeout(() => { this.infoMessage = ''; }, 4000);
      }
    });
  }

  toggleBlock(userId: string) {
    apiUserToggleBlock(this.http, userId).subscribe({
      next: () => {
        this.loadAdminData();
        const user = this.allUsers.find(u => u.id === userId);
        this.infoMessage = user?.blocked 
          ? 'El usuario ha sido desbloqueado.' 
          : 'El usuario ha sido bloqueado del sistema.';
        setTimeout(() => { this.infoMessage = ''; }, 4000);
      },
      error: () => {
        this.infoMessage = 'Error al actualizar el estado del usuario.';
        setTimeout(() => { this.infoMessage = ''; }, 4000);
      }
    });
  }

  get pendingComplexes(): ResponseComplexGet[] {
    return this.allComplexes.filter(c => c.status === 'pending');
  }

  get approvedComplexes(): ResponseComplexGet[] {
    return this.allComplexes.filter(c => c.status === 'approved');
  }

  get filteredUsers(): ResponseUserGet[] {
    if (!this.searchQuery.trim()) return this.allUsers;
    const q = this.searchQuery.toLowerCase();
    return this.allUsers.filter(u => 
      (u.name && u.name.toLowerCase().includes(q)) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.role && u.role.toLowerCase().includes(q))
    );
  }

  get filteredComplexes(): ResponseComplexGet[] {
    if (!this.searchQuery.trim()) return this.allComplexes;
    const q = this.searchQuery.toLowerCase();
    return this.allComplexes.filter(c => 
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.district && c.district.toLowerCase().includes(q)) ||
      (c.address && c.address.toLowerCase().includes(q))
    );
  }

  get filteredBookings(): ResponseBookingGetAll[] {
    if (!this.searchQuery.trim()) return this.allBookings;
    const q = this.searchQuery.toLowerCase();
    return this.allBookings.filter(b => 
      (b.clientName && b.clientName.toLowerCase().includes(q)) ||
      (b.complexName && b.complexName.toLowerCase().includes(q)) ||
      (b.sport && b.sport.toLowerCase().includes(q)) ||
      (b.date && b.date.toLowerCase().includes(q))
    );
  }

  setTimeRange(range: '3m' | '6m' | '1y' | 'all') {
    this.activeTimeRange = range;
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
