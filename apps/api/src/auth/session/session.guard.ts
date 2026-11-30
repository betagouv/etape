import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";

import type { FrontRequest } from "../front.guard.js";
import { SessionService } from "./session.service.js";
import type { AccountSession } from "./session.types.js";

/** Requête à laquelle le garde a rattaché la session résolue. */
export interface AuthenticatedRequest extends Request {
  session: AccountSession;
}

/**
 * Exige une session valide et la rattache à la requête. Toute requête qu'il
 * laisse passer compte comme une activité : la fin d'inactivité est repoussée.
 *
 * À poser sur chaque route qui manipule les données d'une personne, pour qu'on
 * n'y réinvente pas une relecture de cookie.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly sessions: SessionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    // `FrontGuard`, global, a déjà reconnu le front.
    const session = await this.sessions.readSession(request, (request as FrontRequest).front);

    if (!session) throw new UnauthorizedException();

    (request as AuthenticatedRequest).session = await this.sessions.recordActivity(session);
    return true;
  }
}

/** Le compte de la session que `SessionGuard` a rattachée à la requête. */
export const CurrentAccountId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().session.accountId,
);
