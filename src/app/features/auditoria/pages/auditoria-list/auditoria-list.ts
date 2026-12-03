import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { PaginaResponse } from '../../../../core/models/pagina-response';
import { mensajeError } from '../../../../core/utils/http-error';
import { Paginador } from '../../../../shared/components/paginador/paginador';
import { AuditoriaEvento, FiltroAuditoria } from '../../models/auditoria-evento.model';
import { AuditoriaService } from '../../services/auditoria-service';

@Component({
  selector: 'app-auditoria-list',
  imports: [ReactiveFormsModule, DatePipe, Paginador],
  templateUrl: './auditoria-list.html',
  styleUrl: './auditoria-list.css',
})
export class AuditoriaList implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly servicio = inject(AuditoriaService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private peticion?: Subscription;

  protected readonly resultado = signal<PaginaResponse<AuditoriaEvento> | null>(null);
  protected readonly pagina = signal(0);
  protected readonly tamanio = signal(20);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly filtros = this.fb.group({
    usuario: this.fb.control(''),
    accion: this.fb.control(''),
    desde: this.fb.control(''),
    hasta: this.fb.control(''),
  });

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(q => {
      const pagina = Number(q.get('pagina') ?? '0');
      const tamanio = Number(q.get('tamanio') ?? '20');
      this.pagina.set(Number.isInteger(pagina) && pagina >= 0 ? pagina : 0);
      this.tamanio.set([10, 20, 50, 100].includes(tamanio) ? tamanio : 20);
      this.filtros.patchValue({
        usuario: q.get('usuario') ?? '',
        accion: q.get('accion') ?? '',
        desde: q.get('desde') ?? '',
        hasta: q.get('hasta') ?? '',
      }, { emitEvent: false });
      this.cargar();
    });
    this.destroyRef.onDestroy(() => this.peticion?.unsubscribe());
  }

  buscar(): void {
    const f = this.filtros.getRawValue();
    if (f.desde && f.hasta && f.desde > f.hasta) {
      this.error.set('La fecha inicial no puede ser posterior a la final.');
      return;
    }
    this.navegar({
      usuario: f.usuario.trim() || null,
      accion: f.accion.trim() || null,
      desde: f.desde || null,
      hasta: f.hasta || null,
      pagina: 0,
    });
  }

  limpiar(): void {
    this.filtros.reset();
    this.buscar();
  }
  irA(pagina: number): void { this.navegar({ pagina }); }
  cambiarTamanio(tamanio: number): void { this.navegar({ tamanio, pagina: 0 }); }

  private navegar(cambios: Record<string, string | number | null>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: cambios,
      queryParamsHandling: 'merge',
    });
  }

  private cargar(): void {
    const f = this.filtros.getRawValue();
    if (f.desde && f.hasta && f.desde > f.hasta) {
      this.error.set('Rango de fechas inválido.');
      return;
    }
    this.peticion?.unsubscribe();
    this.cargando.set(true);
    this.error.set(null);
    const filtro: FiltroAuditoria = {
      usuario: f.usuario || null,
      accion: f.accion || null,
      desde: f.desde || null,
      hasta: f.hasta || null,
    };
    this.peticion = this.servicio.buscar(filtro, this.pagina(), this.tamanio()).subscribe({
      next: r => { this.resultado.set(r); this.cargando.set(false); },
      error: (err: HttpErrorResponse) => {
        this.resultado.set(null);
        this.error.set(mensajeError(err));
        this.cargando.set(false);
      },
    });
  }
}
