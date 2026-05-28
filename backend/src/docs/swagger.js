const swaggerJsdoc = require('swagger-jsdoc');
const env = require('../config/env');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Multi-Courier Integration Platform API',
      version: '1.0.0',
      description: `
## Overview
A courier-agnostic shipment management platform.

## Authentication
All order endpoints require a Bearer JWT token.
Get one via **POST /api/v1/auth/login**.

## Adding a New Courier
1. Create \`src/couriers/<name>/<Name>Adapter.js\` extending \`CourierAdapter\`
2. Register in \`src/couriers/CourierRegistry.js\`
3. Add config to \`src/config/env.js\`  
**Zero other changes required.**

## Supported Couriers
- \`urbanebolt\` — UrbaneBolt UAT
- \`mockcourier\` — Mock/test courier
      `,
    },
    servers: [
      { url: `http://localhost:${env.PORT}`, description: 'Development' },
      { url: 'https://api.yourcourierdomain.com', description: 'Production' },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', example: 'VALIDATION_ERROR' },
                message: { type: 'string' },
                details: { type: 'array', items: { type: 'object' } },
              },
            },
            request_id: { type: 'string', format: 'uuid' },
          },
        },
        OrderStatus: {
          type: 'string',
          enum: [
            'PENDING', 'CREATED', 'PICKED_UP', 'IN_TRANSIT',
            'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED',
            'FAILED', 'RETURN_IN_TRANSIT', 'RETURNED',
          ],
        },
        Address: {
          type: 'object',
          required: ['line1', 'city', 'state', 'pincode'],
          properties: {
            line1: { type: 'string', example: '42, MG Road' },
            line2: { type: 'string' },
            city: { type: 'string', example: 'Mumbai' },
            state: { type: 'string', example: 'Maharashtra' },
            pincode: { type: 'string', example: '400001' },
            country: { type: 'string', default: 'IN' },
          },
        },
        Contact: {
          type: 'object',
          required: ['name', 'phone'],
          properties: {
            name: { type: 'string' },
            phone: { type: 'string', pattern: '^[6-9]\\d{9}$' },
            email: { type: 'string', format: 'email' },
            address: { $ref: '#/components/schemas/Address' },
          },
        },
        PackageDetails: {
          type: 'object',
          required: ['weight'],
          properties: {
            weight: { type: 'number', description: 'Weight in kg', example: 0.5 },
            dimensions: {
              type: 'object',
              properties: {
                length: { type: 'number' },
                breadth: { type: 'number' },
                height: { type: 'number' },
              },
            },
            declared_value: { type: 'number', example: 999 },
            items_count: { type: 'integer', default: 1 },
            description: { type: 'string' },
          },
        },
        CreateOrderRequest: {
          type: 'object',
          required: ['internal_order_id', 'courier_partner', 'sender', 'receiver', 'package'],
          properties: {
            internal_order_id: { type: 'string', example: 'ORD-2024-001' },
            courier_partner: { type: 'string', example: 'urbanebolt', enum: ['urbanebolt', 'mockcourier'] },
            sender: { $ref: '#/components/schemas/Contact' },
            receiver: { $ref: '#/components/schemas/Contact' },
            package: { $ref: '#/components/schemas/PackageDetails' },
            payment_mode: { type: 'string', enum: ['PREPAID', 'COD'], default: 'PREPAID' },
            cod_amount: { type: 'number', default: 0 },
            metadata: { type: 'object' },
          },
        },
      },
    },
    security: [{ BearerAuth: [] }],
  },
  apis: ['./src/routes/**/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
