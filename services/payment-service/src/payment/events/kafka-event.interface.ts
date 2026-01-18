export interface KafkaEventEnvelope<T> {
  eventId: string;
  eventType: string;
  timestamp: string;
  correlationId: string;
  source: string;
  data: T;
}
