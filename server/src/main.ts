import 'reflect-metadata';
import { ArgumentsHost, Catch } from '@nestjs/common';
import { BaseExceptionFilter, HttpAdapterHost, NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module';

@Catch()
class CauseLoggingFilter extends BaseExceptionFilter {
    catch(exception: unknown, host: ArgumentsHost) {
        if (exception && typeof exception === 'object' && 'cause' in exception) {
            console.error('Error cause:', (exception as { cause: unknown }).cause);
        }
        super.catch(exception, host);
    }
}

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);
    const { httpAdapter } = app.get(HttpAdapterHost);
    app.useGlobalFilters(new CauseLoggingFilter(httpAdapter));
    app.useBodyParser('json', { limit: '2mb' });
    app.setGlobalPrefix('api');
    app.enableCors({
        origin: process.env.CORS_ORIGIN || true,
    });

    const port = Number(process.env.PORT || 4000);
    await app.listen(port, '0.0.0.0');
    console.log(`AutoWiki API listening on port ${port}`);
}

bootstrap();
