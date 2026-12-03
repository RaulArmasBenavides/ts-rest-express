import 'dotenv/config';
import { Server } from './src/presentation/Server';
import { AppRoutes } from './src/presentation/routes/v1';

const server = new Server();
server.setRoutes(AppRoutes.routes);
server.listen();
