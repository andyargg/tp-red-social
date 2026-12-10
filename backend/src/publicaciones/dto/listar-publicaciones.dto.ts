import { IsIn, IsMongoId, IsOptional } from 'class-validator';
import { PaginacionDto } from './paginacion.dto.js';

export const ORDENES = [
  'fecha',
  'meGusta',
  'guardados',
  'compartidos',
] as const;
export type Orden = (typeof ORDENES)[number];

export class ListarPublicacionesDto extends PaginacionDto {
  @IsOptional()
  @IsIn(ORDENES, {
    message: 'orden debe ser "fecha", "meGusta", "guardados" o "compartidos"',
  })
  orden: Orden = 'fecha';

  @IsOptional()
  @IsMongoId({ message: 'usuario debe ser un id válido' })
  usuario?: string;
}
