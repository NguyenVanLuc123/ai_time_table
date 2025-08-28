/* eslint-disable */

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { Transporter, SendMailOptions } from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: Transporter;

  constructor(private configService: ConfigService) {
    const user = this.configService.get<string>('EMAIL_USER')!;
    const pass = this.configService.get<string>('EMAIL_PASS')!;

    const transport = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user,
        pass,
      },
    });

    // ép kiểu chính xác ở đây
    this.transporter = transport as Transporter;
  }

  async sendMail(to: string, subject: string, html: string): Promise<void> {
    const mailOptions: SendMailOptions = {
      from: 'AI Timetable',
      to,
      subject,
      html,
    };

    await this.transporter.sendMail(mailOptions);
  }
}
