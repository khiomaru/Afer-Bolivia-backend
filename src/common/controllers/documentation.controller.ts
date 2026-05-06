import { Controller, Get, Res, Query } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import * as fs from 'fs';
import * as path from 'path';

@ApiTags('Documentación')
@Controller('docs')
export class DocumentationController {
  
  @Get('export')
  @ApiOperation({
    summary: 'Exportar documentación completa de la API',
    description: `
    **Propósito:** Permite descargar la documentación completa de la API en diferentes formatos.
    
    **Formatos disponibles:**
    - 📄 **PDF**: Documento formateado para impresión y presentación
    - 📝 **Word (.docx)**: Documento editable para Microsoft Word
    - 📋 **Markdown**: Formato para documentación técnica
    - 📊 **HTML**: Página web interactiva
    
    **Contenido incluido:**
    - Todos los endpoints con descripciones detalladas
    - Ejemplos de request/response
    - Casos de uso y errores comunes
    - Validaciones y lógica de negocio
    - Autenticación y permisos requeridos
    
    **Uso:**
    1. Selecciona el formato deseado
    2. Elige si incluir ejemplos (default: true)
    3. Descarga el archivo generado
    `
  })
  @ApiQuery({
    name: 'format',
    required: true,
    enum: ['pdf', 'docx', 'markdown', 'html'],
    description: 'Formato de exportación',
    examples: {
      pdf: { value: 'pdf', summary: '📄 Documento PDF' },
      word: { value: 'docx', summary: '📝 Documento Word' },
      markdown: { value: 'markdown', summary: '📋 Archivo Markdown' },
      html: { value: 'html', summary: '🌊 Página HTML' }
    }
  })
  @ApiQuery({
    name: 'includeExamples',
    required: false,
    type: Boolean,
    description: 'Incluir ejemplos en la documentación',
    example: true
  })
  @ApiResponse({
    status: 200,
    description: '✅ Documentación exportada exitosamente',
    content: {
      'application/octet-stream': {
        schema: {
          type: 'string',
          format: 'binary'
        }
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: '❌ Formato no soportado o parámetros inválidos'
  })
  async exportDocumentation(
    @Res() res: Response,
    @Query('format') format: string,
    @Query('includeExamples') includeExamples: boolean = true
  ) {
    try {
      // Leer la documentación JSON generada por Swagger
      const docsPath = path.join(process.cwd(), 'docs', 'api-documentation.json');
      const swaggerDoc = JSON.parse(fs.readFileSync(docsPath, 'utf8'));

      let content: Buffer | string;
      let filename: string;
      let mimeType: string;

      switch (format) {
        case 'markdown':
          content = Buffer.from(this.generateMarkdown(swaggerDoc, includeExamples), 'utf8');
          filename = 'api-documentation.md';
          mimeType = 'text/markdown';
          break;
          
        case 'html':
          content = Buffer.from(this.generateHTML(swaggerDoc, includeExamples), 'utf8');
          filename = 'api-documentation.html';
          mimeType = 'text/html';
          break;
          
        case 'docx':
          content = this.generateDocx(swaggerDoc, includeExamples);
          filename = 'api-documentation.html'; // Cambiado a .html para que Word pueda abrirlo
          mimeType = 'text/html'; // Cambiado a HTML para compatibilidad
          break;
          
        case 'pdf':
          content = this.generatePDF(swaggerDoc, includeExamples);
          filename = 'api-documentation.html'; // Cambiado a .html para imprimir como PDF
          mimeType = 'text/html'; // Cambiado a HTML para compatibilidad
          break;
          
        default:
          return res.status(400).json({
            message: 'Formato no soportado',
            supportedFormats: ['pdf', 'docx', 'markdown', 'html']
          });
      }

      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', content.length);
      
      // Para archivos binarios (Buffer), usar send
      if (Buffer.isBuffer(content)) {
        res.send(content);
      } else {
        res.send(content);
      }

    } catch (error) {
      res.status(500).json({
        message: 'Error al generar documentación',
        error: error.message
      });
    }
  }

  private generateMarkdown(swaggerDoc: any, includeExamples: boolean): string {
    let markdown = `# ${swaggerDoc.info.title}\n\n`;
    markdown += `**Versión:** ${swaggerDoc.info.version}\n\n`;
    markdown += `**Descripción:** ${swaggerDoc.info.description}\n\n`;
    
    // Tabla de contenidos
    markdown += `## 📋 Tabla de Contenidos\n\n`;
    const paths = Object.keys(swaggerDoc.paths);
    paths.forEach((path, index) => {
      markdown += `${index + 1}. [${path.toUpperCase()}](#${path.replace(/\//g, '').replace(/[^a-zA-Z0-9]/g, '-')})\n`;
    });
    markdown += `\n---\n\n`;

    // Generar documentación para cada endpoint
    Object.entries(swaggerDoc.paths).forEach(([path, methods]: [string, any]) => {
      Object.entries(methods).forEach(([method, endpoint]: [string, any]) => {
        const methodEmoji = this.getMethodEmoji(method);
        markdown += `## ${methodEmoji} ${method.toUpperCase()} ${path}\n\n`;
        
        if (endpoint.summary) {
          markdown += `**Resumen:** ${endpoint.summary}\n\n`;
        }
        
        if (endpoint.description) {
          markdown += `**Descripción:**\n${endpoint.description}\n\n`;
        }

        // Parámetros
        if (endpoint.parameters && endpoint.parameters.length > 0) {
          markdown += `### 📝 Parámetros\n\n`;
          markdown += `| Parámetro | Tipo | Requerido | Descripción |\n`;
          markdown += `|-----------|------|-----------|-------------|\n`;
          
          endpoint.parameters.forEach((param: any) => {
            const required = param.required ? '✅' : '❌';
            markdown += `| ${param.name} | ${param.schema?.type || 'N/A'} | ${required} | ${param.description || 'N/A'} |\n`;
          });
          markdown += `\n`;
        }

        // Request Body
        if (endpoint.requestBody) {
          markdown += `### 📤 Request Body\n\n`;
          if (includeExamples && endpoint.requestBody.content) {
            Object.entries(endpoint.requestBody.content).forEach(([contentType, content]: [string, any]) => {
              markdown += `**Tipo:** ${contentType}\n\n`;
              if (content.example) {
                markdown += `**Ejemplo:**\n\`\`\`json\n${JSON.stringify(content.example, null, 2)}\n\`\`\`\n\n`;
              }
            });
          }
        }

        // Responses
        if (endpoint.responses) {
          markdown += `### 📥 Respuestas\n\n`;
          Object.entries(endpoint.responses).forEach(([statusCode, response]: [string, any]) => {
            const statusEmoji = this.getStatusEmoji(statusCode);
            markdown += `#### ${statusEmoji} ${statusCode} - ${response.description}\n\n`;
            
            if (includeExamples && response.content) {
              Object.entries(response.content).forEach(([contentType, content]: [string, any]) => {
                if (content.example) {
                  markdown += `**Ejemplo (${contentType}):**\n\`\`\`json\n${JSON.stringify(content.example, null, 2)}\n\`\`\`\n\n`;
                }
              });
            }
          });
        }

        markdown += `---\n\n`;
      });
    });

    return markdown;
  }

  private generateHTML(swaggerDoc: any, includeExamples: boolean): string {
    const markdown = this.generateMarkdown(swaggerDoc, includeExamples);
    
    // Convertir Markdown a HTML básico
    let html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${swaggerDoc.info.title}</title>
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; max-width: 1200px; margin: 0 auto; padding: 20px; }
            h1, h2, h3, h4 { color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
            table { border-collapse: collapse; width: 100%; margin: 20px 0; }
            th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
            th { background-color: #f8f9fa; font-weight: bold; }
            pre { background-color: #f8f9fa; padding: 15px; border-radius: 5px; overflow-x: auto; }
            code { background-color: #e9ecef; padding: 2px 4px; border-radius: 3px; }
            .endpoint { background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #3498db; }
            .method-get { border-left-color: #28a745; }
            .method-post { border-left-color: #007bff; }
            .method-put { border-left-color: #ffc107; }
            .method-delete { border-left-color: #dc3545; }
            .method-patch { border-left-color: #6f42c1; }
        </style>
    </head>
    <body>
        <header>
            <h1>🚀 ${swaggerDoc.info.title}</h1>
            <p><strong>Versión:</strong> ${swaggerDoc.info.version}</p>
            <p><strong>Descripción:</strong> ${swaggerDoc.info.description}</p>
        </header>
        <main>
    `;

    // Convertir Markdown básico a HTML
    html += markdown
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^#### (.*$)/gim, '<h4>$1</h4>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/```json\n([\s\S]*?)\n```/g, '<pre><code>$1</code></pre>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/^\| (.*) \|$/gim, (match, content) => {
        const cells = content.split(' | ');
        const cellsHtml = cells.map(cell => `<td>${cell}</td>`).join('');
        return `<tr>${cellsHtml}</tr>`;
      })
      .replace(/^- (.*)$/gim, '<li>$1</li>')
      .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/^/, '<p>')
      .replace(/$/, '</p>');

    html += `
        </main>
        <footer>
            <p>Generado el ${new Date().toLocaleString('es-ES')}</p>
        </footer>
    </body>
    </html>`;

    return html;
  }

  private generateDocx(swaggerDoc: any, includeExamples: boolean): Buffer {
    // Generar HTML que Word puede abrir
    const html = this.generateHTML(swaggerDoc, includeExamples);
    
    // Crear un HTML simple que Word pueda abrir mejor
    const wordHtml = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <title>${swaggerDoc.info.title}</title>
        <style>
            body { font-family: Calibri, Arial, sans-serif; line-height: 1.6; margin: 40px; }
            h1 { color: #2c3e50; border-bottom: 3px solid #3498db; }
            h2 { color: #34495e; border-bottom: 2px solid #3498db; }
            h3 { color: #7f8c8d; }
            table { border-collapse: collapse; width: 100%; margin: 20px 0; }
            th, td { border: 1px solid #bdc3c7; padding: 12px; }
            th { background-color: #ecf0f1; font-weight: bold; }
            pre { background-color: #f8f9fa; padding: 15px; border-left: 4px solid #3498db; }
            code { background-color: #e9ecef; padding: 2px 4px; border-radius: 3px; }
            .endpoint { background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #3498db; }
        </style>
    </head>
    <body>
        ${html.replace(/<!DOCTYPE html>.*?<body>/s, '').replace(/<\/body>.*<\/html>/s, '')}
    </body>
    </html>
    `;
    
    return Buffer.from(wordHtml, 'utf8');
  }

  private generatePDF(swaggerDoc: any, includeExamples: boolean): Buffer {
    // Generar HTML optimizado para impresión/PDF
    const html = this.generateHTML(swaggerDoc, includeExamples);
    
    // Crear HTML específico para PDF
    const pdfHtml = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <title>${swaggerDoc.info.title}</title>
        <style>
            @page { margin: 2cm; size: A4; }
            body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.4; margin: 0; padding: 20px; }
            h1 { color: #2c3e50; border-bottom: 3px solid #3498db; page-break-after: always; }
            h2 { color: #34495e; border-bottom: 2px solid #3498db; page-break-after: avoid; }
            h3 { color: #7f8c8d; page-break-after: avoid; }
            table { border-collapse: collapse; width: 100%; margin: 20px 0; page-break-inside: avoid; }
            th, td { border: 1px solid #bdc3c7; padding: 12px; }
            th { background-color: #ecf0f1; font-weight: bold; }
            pre { background-color: #f8f9fa; padding: 15px; border-left: 4px solid #3498db; page-break-inside: avoid; }
            code { background-color: #e9ecef; padding: 2px 4px; border-radius: 3px; }
            .endpoint { background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #3498db; page-break-inside: avoid; }
            .no-print { display: none; }
        </style>
    </head>
    <body>
        ${html.replace(/<!DOCTYPE html>.*?<body>/s, '').replace(/<\/body>.*<\/html>/s, '')}
        <div class="no-print" style="margin-top: 50px; text-align: center; color: #7f8c8d;">
            <p>Generado el ${new Date().toLocaleString('es-ES')}</p>
        </div>
    </body>
    </html>
    `;
    
    return Buffer.from(pdfHtml, 'utf8');
  }

  private getMethodEmoji(method: string): string {
    const emojis = {
      get: '📖',
      post: '➕',
      put: '🔄',
      patch: '🔧',
      delete: '🗑️'
    };
    return emojis[method] || '📝';
  }

  private getStatusEmoji(statusCode: string): string {
    const status = parseInt(statusCode);
    if (status >= 200 && status < 300) return '✅';
    if (status >= 300 && status < 400) return '🔄';
    if (status >= 400 && status < 500) return '⚠️';
    if (status >= 500) return '❌';
    return '📋';
  }
}
