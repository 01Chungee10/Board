import React from 'react';
import {createRoot} from 'react-dom/client';
import {Theme} from '@astryxdesign/core/theme';
import {kyowonBoardTheme} from './astryx/kyowon-board.js';
import KyowonApp from './KyowonApp.jsx';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import './astryx/kyowon-board.css';
import './kyowon.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode><Theme theme={kyowonBoardTheme} mode="light"><KyowonApp/></Theme></React.StrictMode>
);
