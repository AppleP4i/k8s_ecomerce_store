export interface EnvironmentVariables {
  PORT: number;
  PRODUCT_SERVICE_URL: string;
  ORDER_SERVICE_URL: string;
  PAYMENT_SERVICE_URL: string;
  NOTIFICATION_SERVICE_URL: string;
}

export function validate(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const errors: string[] = [];

  const port = Number(config.PORT) || 3000;

  const requiredUrls = [
    'PRODUCT_SERVICE_URL',
    'ORDER_SERVICE_URL',
    'PAYMENT_SERVICE_URL',
    'NOTIFICATION_SERVICE_URL',
  ] as const;

  for (const urlKey of requiredUrls) {
    const value = config[urlKey];
    if (!value || typeof value !== 'string' || value.trim() === '') {
      errors.push(`${urlKey} is required and must be a non-empty string`);
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `Environment validation failed:\n${errors.join('\n')}`,
    );
  }

  return {
    PORT: port,
    PRODUCT_SERVICE_URL: config.PRODUCT_SERVICE_URL as string,
    ORDER_SERVICE_URL: config.ORDER_SERVICE_URL as string,
    PAYMENT_SERVICE_URL: config.PAYMENT_SERVICE_URL as string,
    NOTIFICATION_SERVICE_URL: config.NOTIFICATION_SERVICE_URL as string,
  };
}
