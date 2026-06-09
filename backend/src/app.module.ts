import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { ClaimsService } from './claims.service';

@Module({
  controllers: [AppController],
  providers: [ClaimsService],
})
export class AppModule {}
