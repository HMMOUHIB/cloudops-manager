import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Public } from './auth/decorators/public.decorator';

@Controller('health')
export class AppController {
  constructor(private readonly appService: AppService) {}

  // Docker calls it to know when the API and its database are ready.
  @Public()
  @Get()
  health() {
    return this.appService.health();
  }
}
