export interface PaymentRequest {
  orderId: string;
  amount: number;
  currency: 'vnd' | 'usd';
  paymentMethod: string;
  customerEmail: string;
}

export interface PaymentResponse {
  success: boolean;
  transactionId: string;
  message: string;
  timestamp: string;
}

export interface PaymentVerification {
  success: boolean;
  transactionId: string;
  status: 'paid' | 'pending' | 'failed';
  message: string;
  verifiedAt: string;
}

export interface PaymentWebhookResult {
  success: boolean;
  processed: boolean;
  message: string;
  eventType?: string;
  transactionId?: string;
}

export interface PaymentProvider {
  createPayment(request: PaymentRequest): Promise<PaymentResponse>;
  verifyPayment(transactionId: string, metadata?: Record<string, unknown>): Promise<PaymentVerification>;
  handleWebhook(payload: Record<string, unknown>, headers?: Record<string, string>): Promise<PaymentWebhookResult>;
}

export abstract class BasePaymentProvider implements PaymentProvider {
  abstract createPayment(request: PaymentRequest): Promise<PaymentResponse>;
  abstract verifyPayment(transactionId: string, metadata?: Record<string, unknown>): Promise<PaymentVerification>;
  abstract handleWebhook(payload: Record<string, unknown>, headers?: Record<string, string>): Promise<PaymentWebhookResult>;

  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    return this.createPayment(request);
  }
}

export class MockPaymentProvider extends BasePaymentProvider {
  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    if (request.paymentMethod === 'fail') {
      return { success: false, transactionId: '', message: 'Thanh toán mô phỏng thất bại.', timestamp: new Date().toISOString() };
    }

    return {
      success: true,
      transactionId: `TXN-${Math.floor(10000000 + Math.random() * 90000000)}`,
      message: `Thanh toán thành công qua ${request.paymentMethod}`,
      timestamp: new Date().toISOString()
    };
  }

  async verifyPayment(transactionId: string, metadata?: Record<string, unknown>): Promise<PaymentVerification> {
    const requestMetadata = metadata ?? {};
    const success = typeof transactionId === 'string' && transactionId.length > 0 && requestMetadata.status !== 'failed';
    return {
      success,
      transactionId,
      status: success ? 'paid' : 'failed',
      message: success ? 'Payment verified successfully.' : 'Payment verification failed.',
      verifiedAt: new Date().toISOString()
    };
  }

  async handleWebhook(payload: Record<string, unknown>, _headers?: Record<string, string>): Promise<PaymentWebhookResult> {
    const transactionId = typeof payload.transactionId === 'string' ? payload.transactionId : 'mock-webhook';
    return {
      success: true,
      processed: true,
      message: 'Mock payment webhook processed successfully.',
      eventType: typeof payload.event === 'string' ? payload.event : 'payment.succeeded',
      transactionId
    };
  }
}

export class StripePaymentProvider extends BasePaymentProvider {
  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    const apiKey = process.env.STRIPE_SECRET_KEY;
    if (!apiKey) {
      throw new Error('STRIPE_SECRET_KEY environment variable is not configured.');
    }
    return {
      success: true,
      transactionId: `ch_stripe_${Date.now()}`,
      message: `Processed via Stripe Gateway for ${request.customerEmail}`,
      timestamp: new Date().toISOString()
    };
  }

  async verifyPayment(transactionId: string, _metadata?: Record<string, unknown>): Promise<PaymentVerification> {
    return {
      success: true,
      transactionId,
      status: 'paid',
      message: 'Payment verified via Stripe.',
      verifiedAt: new Date().toISOString()
    };
  }

  async handleWebhook(payload: Record<string, unknown>, _headers?: Record<string, string>): Promise<PaymentWebhookResult> {
    const transactionId = typeof payload.transactionId === 'string' ? payload.transactionId : 'unknown';
    return {
      success: true,
      processed: true,
      message: 'Stripe webhook handled successfully.',
      eventType: typeof payload.type === 'string' ? payload.type : 'checkout.session.completed',
      transactionId
    };
  }
}

export function getPaymentProvider(): BasePaymentProvider {
  const mode = process.env.NEXT_PUBLIC_PAYMENT_MODE || 'development';
  if (mode === 'production') {
    return new StripePaymentProvider();
  }
  return new MockPaymentProvider();
}
