import { enableBrowserStorage } from './publicStorage';
import React from 'react';import{createRoot}from'react-dom/client';import App from'./App';import'./style.css';if(import.meta.env.MODE==='public')enableBrowserStorage();createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);

import './nexus.css';
