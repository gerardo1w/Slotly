import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserProfile } from '../../../auth/auth.service';

@Component({
  selector: 'app-client-user-footer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="border-t border-slate-100 pt-4 space-y-3">
      <div *ngIf="currentUser" class="flex items-center gap-2.5">
        <div class="w-9 h-9 rounded-full bg-[#00a775] flex items-center justify-center text-white text-xs font-bold shadow-sm uppercase">
          {{ userInitials }}
        </div>
        <div>
          <span class="block text-xs font-bold text-slate-800">{{ currentUser.name }}</span>
          <span class="block text-[10px] text-slate-400 font-semibold">Cliente</span>
        </div>
      </div>
      <button
        type="button"
        (click)="logoutClick.emit()"
        class="flex items-center gap-2 px-3 py-1.5 rounded-lg text-rose-500 hover:bg-rose-50 text-[10px] font-bold transition-all border-none outline-none cursor-pointer w-full text-left bg-transparent"
      >
        <i class="pi pi-sign-out"></i> Cerrar sesión
      </button>
    </div>
  `
})
export class ClientUserFooterComponent {
  @Input() currentUser: UserProfile | null = null;
  @Output() readonly logoutClick = new EventEmitter<void>();

  get userInitials(): string {
    const parts = this.currentUser?.name?.trim().split(/\s+/).filter(Boolean) ?? [];
    if (parts.length === 0) {
      return 'CM';
    }
    const second = parts[1]?.[0] ?? '';
    return `${parts[0][0]}${second}`;
  }
}
