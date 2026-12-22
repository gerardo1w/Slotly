import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { take } from 'rxjs/operators';

export type ConfirmSeverity = 'info' | 'warning' | 'danger';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  severity?: ConfirmSeverity;
}

export interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  severity: ConfirmSeverity;
}

@Injectable({
  providedIn: 'root'
})
export class ConfirmDialogService {
  private readonly stateSubject = new BehaviorSubject<ConfirmDialogState | null>(null);
  public readonly state$ = this.stateSubject.asObservable();

  private responseSubject: Subject<boolean> | null = null;

  public confirm(options: ConfirmDialogOptions): Observable<boolean> {
    if (this.responseSubject) {
      this.responseSubject.next(false);
      this.responseSubject.complete();
    }

    this.responseSubject = new Subject<boolean>();
    this.stateSubject.next({
      title: options.title,
      message: options.message,
      confirmLabel: options.confirmLabel ?? 'Confirmar',
      cancelLabel: options.cancelLabel ?? 'Cancelar',
      severity: options.severity ?? 'info'
    });

    return this.responseSubject.asObservable().pipe(take(1));
  }

  public accept(): void {
    this.resolve(true);
  }

  public reject(): void {
    this.resolve(false);
  }

  private resolve(result: boolean): void {
    this.stateSubject.next(null);
    if (this.responseSubject) {
      const subject = this.responseSubject;
      this.responseSubject = null;
      subject.next(result);
      subject.complete();
    }
  }
}
