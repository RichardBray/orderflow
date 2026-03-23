export interface Order {
  id: string;
  customerId: string;
  items: OrderItem[];
  status: OrderStatus;
  total: number;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
}

export type OrderStatus = 'pending' | 'processing' | 'paid' | 'shipped' | 'failed';

export interface PaymentResult {
  success: boolean;
  transactionId?: string;
  error?: string;
  latencyMs: number;
}

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  uptime: number;
  memory: { heapUsed: number; heapTotal: number; rss: number };
  db: { activeConnections: number; poolSize: number };
  disk: { usedPercent: number };
  timestamp: string;
}

export interface ScenarioStage {
  name: string;
  durationMs: number;
  apply(ctx: ScenarioContext): void;
  cleanup?(ctx: ScenarioContext): void;
}

export interface ScenarioDefinition {
  id: string;
  name: string;
  description: string;
  stages: ScenarioStage[];
}

export interface ScenarioContext {
  [key: string]: any;
}

export interface ScenarioState {
  scenarioId: string;
  currentStage: number;
  status: 'running' | 'completed' | 'stopped';
  startedAt: string;
}

export interface SSEEvent {
  type: 'scenario_progress' | 'health_change' | 'order_event';
  data: any;
  timestamp: string;
}
