import { BadRequestException } from '@nestjs/common';

/**
 * Bootstrap-only tenant resolver.
 * IMPORTANT: x-organization-id is NOT authentication. Before deployment, replace
 * this with an authenticated membership context and never trust a client header.
 */
export function requireOrganizationId(value?: string): string {
  if (!value) throw new BadRequestException('En-tête x-organization-id requis.');
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuid.test(value)) throw new BadRequestException('x-organization-id doit être un UUID valide.');
  return value;
}
