import {
  Controller,
  Get,
  Req,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { Request } from 'express';

@ApiTags('Notifications')
@Controller('notifications')
export class NotificationController {
  private readonly notificationServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.notificationServiceUrl = this.configService.get<string>(
      'NOTIFICATION_SERVICE_URL',
      'http://localhost:3004',
    );
  }

  @Get()
  @ApiOperation({ summary: 'List all notifications' })
  @ApiResponse({ status: 200, description: 'List of notifications' })
  async findAll(@Req() req: Request) {
    try {
      const { data } = await firstValueFrom(
        this.httpService.get(`${this.notificationServiceUrl}/notifications`, {
          headers: { 'x-correlation-id': req.headers['x-correlation-id'] as string },
        }),
      );
      return data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new HttpException(
          error.response?.data || 'Service unavailable',
          error.response?.status || HttpStatus.SERVICE_UNAVAILABLE,
        );
      }
      throw error;
    }
  }
}
