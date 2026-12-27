import { Controller, Get, Module } from '@nestjs/common';

import { createCaptchaChallenge } from '../utils/captcha';

@Controller('captcha')
class CaptchaController {
    @Get()
    getChallenge(): { imageDataUrl: string; captchaToken: string } {
        return createCaptchaChallenge();
    }
}

@Module({
    controllers: [CaptchaController],
})
export class CaptchaModule {}
