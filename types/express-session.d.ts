import 'express-session';

declare module 'express-session' {
  interface SessionData {
    userData?: any;
    oldInput?: any;
    errors?: any;
  }
}