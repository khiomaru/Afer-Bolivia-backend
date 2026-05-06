import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FilesService } from './files.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { fileFilter, fileNamer } from './helpers';
import { diskStorage } from 'multer';
import { Response, Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { existsSync, mkdirSync } from 'fs';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Files')
@Controller('files')
export class FilesController {
  constructor(
    private readonly filesService: FilesService,
    private readonly configService: ConfigService,
  ) {}

  @Post(':folder')
  @UseInterceptors(
    FileInterceptor('file', {
      fileFilter: fileFilter,
      // limits: { fileSize: 1000 },
      storage: diskStorage({
        destination: (req: Request, file: Express.Multer.File, cb) => {
          const folder = (req.params.folder as string) || 'products';
          const destinationPath = `./static/${folder}`;
          if (!existsSync(destinationPath)) {
            mkdirSync(destinationPath, { recursive: true });
          }
          cb(null, destinationPath);
        },
        filename: fileNamer,
      }),
    }),
  )
  uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @Param('folder') folder: string,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');

    const secureUrl = `${this.configService.get('HOST_API_IMAGES')}/files/${folder}/${file.filename}`;
    return secureUrl;
  }

  @Get(':folder/:imageName')
  findImage(
    @Res() res: Response,
    @Param('folder') folder: string,
    @Param('imageName') imageName: string,
  ) {
    const path = this.filesService.getStaticImage(imageName, folder);
    res.sendFile(path);
  }
}
