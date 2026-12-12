import './styles/main.css';
import { Router } from './router/router.js';
import { routes } from './router/routes.js';
import { AppShell } from './components/AppShell.js';

const app = document.getElementById('app');
const shell = AppShell(app);
const router = new Router(shell, routes);
router.start();