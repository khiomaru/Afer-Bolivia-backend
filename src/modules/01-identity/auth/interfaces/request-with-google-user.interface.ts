import { Request } from 'express';
import { GoogleProfile } from '../strategies/google.strategy';

export interface RequestWithGoogleUser extends Request {
  user?: GoogleProfile;
}
