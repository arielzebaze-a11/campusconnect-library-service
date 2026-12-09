import { Injectable, OnModuleInit } from '@nestjs/common';
import * as amqp from 'amqplib';

@Injectable()
export class RabbitMqPublisher implements OnModuleInit {
  private channel: amqp.Channel | null = null;
  private readonly exchange = 'campusconnect.library.events';

  async onModuleInit() {
    const url = process.env.RABBITMQ_URL || 'amqp://guest:guest@campus-rabbitmq:5672';
    try {
      const connection = await amqp.connect(url);
      this.channel = await connection.createChannel();
      await this.channel.assertExchange(this.exchange, 'topic', { durable: true });
      console.log('Connected to RabbitMQ exchange:', this.exchange);
    } catch (err) {
      console.warn('RabbitMQ not reachable yet, events will be logged locally:', err.message);
    }
  }

  async publish(routingKey: string, payload: Record<string, any>) {
    const message = JSON.stringify({
      eventType: routingKey,
      timestamp: new Date().toISOString(),
      data: payload,
    });

    if (this.channel) {
      this.channel.publish(this.exchange, routingKey, Buffer.from(message));
    } else {
      console.log(`[EVENT-FALLBACK] ${routingKey}:`, message);
    }
  }
}
