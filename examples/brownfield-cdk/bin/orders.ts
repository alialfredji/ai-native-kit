import { App } from 'aws-cdk-lib';
import { OrdersStack } from '../lib/orders-stack';

const app = new App();
const env = app.node.tryGetContext('env') ?? 'dev';
new OrdersStack(app, `Orders-${env}`, { stage: env });
