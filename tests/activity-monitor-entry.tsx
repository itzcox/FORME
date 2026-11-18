import React from 'react';
import {createRoot} from 'react-dom/client';
import {ActivityMonitor} from '../src/components/activity-monitor';
createRoot(document.getElementById('activity-test-root')!).render(<ActivityMonitor/>);
