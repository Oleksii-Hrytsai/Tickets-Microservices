import { Injectable, Inject, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';

@Injectable()
export class KafkaService implements OnModuleInit {
  constructor(
    @Inject('KAFKA_SERVICE') private readonly kafkaClient: ClientKafka,
  ) {}

  async onModuleInit() {
    await this.kafkaClient.connect();
    console.log('[KafkaService] Connected to Kafka');
  }

  async publish(topic: string, data: any): Promise<void> {
    try {
      console.log(`[KafkaService] Publishing event to topic: ${topic}`, data);
      await this.kafkaClient.emit(topic, data);
      console.log(`[KafkaService] Event published successfully to topic: ${topic}`);
    } catch (error) {
      console.error(`[KafkaService] Error publishing event to topic ${topic}:`, error);
      throw error;
    }
  }
}

