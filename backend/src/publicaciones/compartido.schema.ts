import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { Usuario } from '../usuarios/usuario.schema.js';
import { Publicacion } from './publicacion.schema.js';

@Schema({ timestamps: true, collection: 'compartidos' })
export class Compartido {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Publicacion.name,
    required: true,
    index: true,
  })
  publicacion: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Usuario.name,
    required: true,
  })
  deUsuario: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Usuario.name,
    required: true,
    index: true,
  })
  paraUsuario: Types.ObjectId;
}

export type CompartidoDocument = HydratedDocument<Compartido>;

export const CompartidoSchema = SchemaFactory.createForClass(Compartido);
