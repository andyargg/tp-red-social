import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { PayloadToken } from '../auth/payload-token.js';
import { ImagenesService } from '../imagenes/imagenes.service.js';
import { UsuariosService } from '../usuarios/usuarios.service.js';
import { Compartido } from './compartido.schema.js';
import { CrearPublicacionDto } from './dto/crear-publicacion.dto.js';
import {
  ListarPublicacionesDto,
  Orden,
} from './dto/listar-publicaciones.dto.js';
import { PaginacionDto } from './dto/paginacion.dto.js';
import { Publicacion } from './publicacion.schema.js';

export const DATOS_AUTOR = 'nombre apellido nombreUsuario imagenPerfil';
const PROYECCION_AUTOR = Object.fromEntries(
  DATOS_AUTOR.split(' ').map((campo) => [campo, 1]),
);

@Injectable()
export class PublicacionesService {
  constructor(
    @InjectModel(Publicacion.name)
    private readonly publicaciones: Model<Publicacion>,
    @InjectModel(Compartido.name)
    private readonly compartidos: Model<Compartido>,
    private readonly imagenes: ImagenesService,
    private readonly usuarios: UsuariosService,
  ) {}

  async crear(
    dto: CrearPublicacionDto,
    autor: string,
    imagen?: Express.Multer.File,
  ) {
    const url = imagen
      ? await this.imagenes.subir(imagen, 'publicaciones')
      : null;
    const publicacion = await this.publicaciones
      .create({
        autor: new Types.ObjectId(autor),
        titulo: dto.titulo,
        mensaje: dto.mensaje,
        imagen: url,
      })
      .catch(async (error: unknown) => {
        await this.imagenes.eliminar(url);
        throw error;
      });
    return this.detalle(publicacion._id, autor);
  }

  async listar(
    { orden, usuario, offset, limit }: ListarPublicacionesDto,
    yo: string,
  ) {
    const filtro: Record<string, unknown> = { activa: true };
    if (usuario) filtro.autor = new Types.ObjectId(usuario);

    const criterio: Record<string, 1 | -1> =
      orden === 'fecha'
        ? { createdAt: -1, _id: -1 }
        : { cantidad: -1, createdAt: -1, _id: -1 };

    const contar: Record<Orden, PipelineStage[]> = {
      fecha: [],
      meGusta: [{ $addFields: { cantidad: { $size: '$meGusta' } } }],
      guardados: [
        {
          $addFields: {
            cantidad: { $size: { $ifNull: ['$guardadaPor', []] } },
          },
        },
      ],
      compartidos: [
        {
          $lookup: {
            from: 'compartidos',
            localField: '_id',
            foreignField: 'publicacion',
            as: 'compartidos',
          },
        },
        { $addFields: { cantidad: { $size: '$compartidos' } } },
      ],
    };

    const [publicaciones, total] = await Promise.all([
      this.publicaciones.aggregate([
        { $match: filtro },
        ...contar[orden],
        { $sort: criterio },
        { $skip: offset },
        { $limit: limit },
        ...armarRespuesta(yo),
      ]),
      this.publicaciones.countDocuments(filtro),
    ]);
    return { publicaciones, total, offset, limit };
  }

  async listarGuardadas({ offset, limit }: PaginacionDto, yo: string) {
    const filtro = { activa: true, guardadaPor: new Types.ObjectId(yo) };
    const [publicaciones, total] = await Promise.all([
      this.publicaciones.aggregate([
        { $match: filtro },
        { $sort: { createdAt: -1, _id: -1 } },
        { $skip: offset },
        { $limit: limit },
        ...armarRespuesta(yo),
      ]),
      this.publicaciones.countDocuments(filtro),
    ]);
    return { publicaciones, total, offset, limit };
  }

  obtener(id: string, yo: string) {
    return this.detalle(id, yo);
  }

  async eliminar(id: string, usuario: PayloadToken) {
    const publicacion = await this.buscarActiva(id);
    const esAutor = publicacion.autor.equals(usuario.sub);
    if (!esAutor && usuario.perfil !== 'administrador') {
      throw new ForbiddenException(
        'Solo podés eliminar tus propias publicaciones',
      );
    }
    publicacion.activa = false;
    await publicacion.save();
    await this.compartidos.deleteMany({ publicacion: id });
  }

  async darMeGusta(id: string, yo: string) {
    const { modifiedCount } = await this.publicaciones.updateOne(
      { _id: id, activa: true, meGusta: { $ne: yo } },
      { $addToSet: { meGusta: yo } },
    );
    if (!modifiedCount) {
      await this.buscarActiva(id);
      throw new ConflictException('Ya le diste me gusta a esta publicación');
    }
    return this.detalle(id, yo);
  }

  async quitarMeGusta(id: string, yo: string) {
    const { modifiedCount } = await this.publicaciones.updateOne(
      { _id: id, activa: true, meGusta: yo },
      { $pull: { meGusta: yo } },
    );
    if (!modifiedCount) {
      await this.buscarActiva(id);
      throw new ConflictException(
        'No le habías dado me gusta a esta publicación',
      );
    }
    return this.detalle(id, yo);
  }

  async guardar(id: string, yo: string) {
    const { modifiedCount } = await this.publicaciones.updateOne(
      { _id: id, activa: true, guardadaPor: { $ne: yo } },
      { $addToSet: { guardadaPor: yo } },
    );
    if (!modifiedCount) {
      await this.buscarActiva(id);
      throw new ConflictException('Ya tenés guardada esta publicación');
    }
    return this.detalle(id, yo);
  }

  async quitarGuardado(id: string, yo: string) {
    const { modifiedCount } = await this.publicaciones.updateOne(
      { _id: id, activa: true, guardadaPor: yo },
      { $pull: { guardadaPor: yo } },
    );
    if (!modifiedCount) {
      await this.buscarActiva(id);
      throw new ConflictException('No tenías guardada esta publicación');
    }
    return this.detalle(id, yo);
  }

  async compartir(id: string, yo: string, para: string) {
    if (para.toLowerCase() === yo) {
      throw new BadRequestException('No podés compartirte una publicación');
    }
    await this.buscarActiva(id);
    const destino = await this.usuarios.buscarPorId(para);
    if (!destino?.activo) {
      throw new NotFoundException('El usuario destino no existe');
    }
    const datos = { publicacion: id, deUsuario: yo, paraUsuario: para };
    if (await this.compartidos.exists(datos)) {
      throw new ConflictException(
        `Ya le compartiste esta publicación a @${destino.nombreUsuario}`,
      );
    }
    return this.compartidos.create(datos);
  }

  async listarCompartidas({ offset, limit }: PaginacionDto, yo: string) {
    const filtro = { paraUsuario: new Types.ObjectId(yo) };
    const [compartidas, total] = await Promise.all([
      this.compartidos.aggregate([
        { $match: filtro },
        { $sort: { createdAt: -1, _id: -1 } },
        { $skip: offset },
        { $limit: limit },
        {
          $lookup: {
            from: 'publicaciones',
            localField: 'publicacion',
            foreignField: '_id',
            as: 'publicacion',
            pipeline: [{ $match: { activa: true } }, ...armarRespuesta(yo)],
          },
        },
        { $unwind: '$publicacion' },
        {
          $lookup: {
            from: 'usuarios',
            localField: 'deUsuario',
            foreignField: '_id',
            as: 'deUsuario',
            pipeline: [{ $project: PROYECCION_AUTOR }],
          },
        },
        { $unwind: '$deUsuario' },
      ]),
      this.compartidos.countDocuments(filtro),
    ]);
    return { compartidas, total, offset, limit };
  }

  async buscarActiva(id: string) {
    const publicacion = await this.publicaciones.findOne({
      _id: id,
      activa: true,
    });
    if (!publicacion) {
      throw new NotFoundException('La publicación no existe o fue eliminada');
    }
    return publicacion;
  }

  private async detalle(id: string | Types.ObjectId, yo: string) {
    const [publicacion] = await this.publicaciones.aggregate([
      { $match: { _id: new Types.ObjectId(id), activa: true } },
      ...armarRespuesta(yo),
    ]);
    if (!publicacion) {
      throw new NotFoundException('La publicación no existe o fue eliminada');
    }
    return publicacion;
  }
}

function armarRespuesta(yo: string): PipelineStage.FacetPipelineStage[] {
  return [
    {
      $lookup: {
        from: 'usuarios',
        localField: 'autor',
        foreignField: '_id',
        as: 'autor',
        pipeline: [{ $project: PROYECCION_AUTOR }],
      },
    },
    { $unwind: '$autor' },
    {
      $lookup: {
        from: 'comentarios',
        localField: '_id',
        foreignField: 'publicacion',
        as: 'comentarios',
        pipeline: [{ $count: 'total' }],
      },
    },
    {
      $lookup: {
        from: 'compartidos',
        localField: '_id',
        foreignField: 'publicacion',
        as: 'compartidos',
        pipeline: [{ $count: 'total' }],
      },
    },
    {
      $addFields: {
        cantidadMeGusta: { $size: '$meGusta' },
        meGustaYo: { $in: [new Types.ObjectId(yo), '$meGusta'] },
        cantidadGuardados: { $size: { $ifNull: ['$guardadaPor', []] } },
        guardadaYo: {
          $in: [new Types.ObjectId(yo), { $ifNull: ['$guardadaPor', []] }],
        },
        cantidadComentarios: {
          $ifNull: [{ $first: '$comentarios.total' }, 0],
        },
        cantidadCompartidos: {
          $ifNull: [{ $first: '$compartidos.total' }, 0],
        },
      },
    },
    {
      $project: {
        meGusta: 0,
        guardadaPor: 0,
        comentarios: 0,
        compartidos: 0,
        cantidad: 0,
        activa: 0,
        __v: 0,
      },
    },
  ];
}
