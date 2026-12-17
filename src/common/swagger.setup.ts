import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { appConfig } from '../config/app.config';

type JsonObject = Record<string, unknown>;

function asObject(value: unknown): JsonObject | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as JsonObject)
    : undefined;
}

function resolveSchema(document: JsonObject, schema: JsonObject): JsonObject {
  if (typeof schema.$ref === 'string') {
    const ref = schema.$ref.replace(/^#\/components\/schemas\//, '').replaceAll('~1', '/').replaceAll('~0', '~');
    const components = asObject(document.components);
    const schemas = asObject(components?.schemas);
    const resolved = asObject(schemas?.[ref]);
    return resolved ? resolveSchema(document, resolved) : schema;
  }
  return schema;
}

function exampleForProperty(document: JsonObject, name: string, schema: JsonObject): unknown {
  if (schema.example !== undefined) return schema.example;
  if (Array.isArray(schema.enum) && schema.enum.length > 0) return schema.enum[0];

  const resolved = resolveSchema(document, schema);
  const type = resolved.type ?? (resolved.properties ? 'object' : undefined);
  if (type === 'array') {
    const items = asObject(resolved.items);
    return items ? [exampleForProperty(document, name, items)] : [];
  }
  if (type === 'object' || resolved.properties) {
    const properties = asObject(resolved.properties);
    if (!properties) return {};
    return Object.fromEntries(
      Object.entries(properties).map(([propertyName, property]) => [
        propertyName,
        exampleForProperty(document, propertyName, resolveSchema(document, asObject(property) ?? {})),
      ]),
    );
  }

  const lowerName = name.toLowerCase();
  if (lowerName.includes('email')) return 'customer@addiseats.test';
  if (lowerName.includes('password')) return 'Password123!';
  if (lowerName.includes('token')) return 'replace-with-a-valid-token';
  if (lowerName.includes('phone')) return '+251911111111';
  if (lowerName.includes('area')) return 'Bole';
  if (lowerName.includes('customer')) return 'Customer Example';
  if (lowerName.includes('name')) return 'Example name';
  if (lowerName.includes('status')) return 'PENDING';
  if (lowerName.includes('date') || lowerName.includes('time')) return '2026-12-17T17:00:00.000Z';
  if (lowerName.includes('id')) return 1;
  if (lowerName.includes('quantity')) return 1;
  if (lowerName.includes('price') || lowerName.includes('total')) return 100;
  if (type === 'integer') return 1;
  if (type === 'number') return 100;
  if (type === 'boolean') return true;
  return 'example';
}

function requestExample(document: JsonObject, schema: JsonObject): unknown {
  const resolved = resolveSchema(document, schema);
  if (resolved.properties) {
    const properties = asObject(resolved.properties);
    if (!properties) return {};
    return Object.fromEntries(
      Object.entries(properties).map(([name, property]) => [
        name,
        exampleForProperty(document, name, resolveSchema(document, asObject(property) ?? {})),
      ]),
    );
  }
  return exampleForProperty(document, 'value', resolved);
}

function enrichSwaggerDocument(document: JsonObject): void {
  const paths = asObject(document.paths);
  if (!paths) return;
  const methods = new Set(['get', 'post', 'put', 'patch', 'delete', 'options', 'head']);

  for (const pathItemValue of Object.values(paths)) {
    const pathItem = asObject(pathItemValue);
    if (!pathItem) continue;
    for (const [method, operationValue] of Object.entries(pathItem)) {
      if (!methods.has(method)) continue;
      const operation = asObject(operationValue);
      if (!operation) continue;

      const requestBody = asObject(operation.requestBody);
      if (requestBody) {
        const content = asObject(requestBody.content);
        for (const [mediaType, mediaValue] of Object.entries(content ?? {})) {
          if (!mediaType.includes('json')) continue;
          const media = asObject(mediaValue);
          if (!media) continue;
          if (media.example === undefined && media.examples === undefined) {
            const schema = asObject(media.schema);
            if (schema) media.example = requestExample(document, schema);
          }
        }
      }

      const responses = asObject(operation.responses) ?? {};
      operation.responses = responses;
      const hasFailure = Object.keys(responses).some((status) => /^[45]/.test(status));
      if (!hasFailure) {
        responses['400'] = { description: 'Invalid request or validation failure' };
        responses['401'] = { description: 'Authentication required or credentials invalid' };
        responses['403'] = { description: 'Caller is not authorized for this operation' };
        responses['404'] = { description: 'Requested resource was not found' };
        responses['422'] = { description: 'Request is well-formed but violates a domain rule' };
        responses['500'] = { description: 'Unexpected server failure' };
      }
    }
  }
}

export function setupSwagger(app: INestApplication): void {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Addis Eats API')
      .setDescription(
        'A real, order-ready Addis Eats API for restaurants, dishes, delivery orders, and JWT-authenticated users.',
      )
      .setVersion('1.0')
      .addTag('App')
      .addTag('Auth')
      .addTag('Restaurants')
      .addTag('Dishes')
      .addTag('Orders')
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        'bearer',
      )
      .build(),
  );

  enrichSwaggerDocument(document as unknown as JsonObject);
  writeFileSync(join(process.cwd(), 'openapi.json'), JSON.stringify(document, null, 2));

  if (!appConfig.isProduction) {
    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
  }
}
