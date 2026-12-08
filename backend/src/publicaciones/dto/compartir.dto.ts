import { IsMongoId, IsNotEmpty } from 'class-validator';

export class CompartirDto {
  @IsMongoId({ message: 'El usuario destino no es válido' })
  @IsNotEmpty({ message: 'Elegí a quién compartirle la publicación' })
  usuario: string;
}
