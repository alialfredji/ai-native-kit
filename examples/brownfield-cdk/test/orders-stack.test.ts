import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { OrdersStack } from '../lib/orders-stack';

test('prod table is retained', () => {
  const t = Template.fromStack(new OrdersStack(new App(), 'T', { stage: 'prod' }));
  t.hasResource('AWS::DynamoDB::Table', { DeletionPolicy: 'Retain' });
});
