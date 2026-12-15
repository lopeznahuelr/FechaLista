import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Navigate, Route } from 'react-router-dom';

import { AppProvider } from './context/AppContext';
import { V3Provider } from './context/V3Context';
import Home from './pages/Home';
import Login from './pages/Login';
import Sponsors from './pages/Sponsors';
import AdminArbitros from './pages/v3/AdminArbitros';
import AdminJornadaDetalle from './pages/v3/AdminJornadaDetalle';
import AdminJornadaNueva from './pages/v3/AdminJornadaNueva';
import AdminJornadas from './pages/v3/AdminJornadas';
import ArbitroHome from './pages/v3/ArbitroHome';
import ArbitroPerfil from './pages/v3/ArbitroPerfil';
import JornadaPublica from './pages/v3/JornadaPublica';
import OrganizadorHome from './pages/v3/OrganizadorHome';
import OrganizadorNueva from './pages/v3/OrganizadorNueva';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

import './theme/variables.css';
import './theme/fechalista.css';
import './theme/app.css';
import './theme/v3.css';

setupIonicReact({ mode: 'md' });

const App: React.FC = () => (
  <IonApp>
    <AppProvider>
      <V3Provider>
        <IonReactRouter>
          <IonRouterOutlet>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/sponsors" element={<Sponsors />} />

            <Route path="/admin" element={<AdminJornadas />} />
            <Route path="/admin/nueva" element={<AdminJornadaNueva />} />
            <Route path="/admin/jornada/:id" element={<AdminJornadaDetalle />} />
            <Route path="/admin/arbitros" element={<AdminArbitros />} />

            <Route path="/arbitro" element={<ArbitroHome />} />
            <Route path="/arbitro/perfil" element={<ArbitroPerfil />} />

            <Route path="/organizador" element={<OrganizadorHome />} />
            <Route path="/organizador/nueva" element={<OrganizadorNueva />} />

            <Route path="/j/:codigo" element={<JornadaPublica />} />

            {/* Rutas anteriores -> sistema unificado */}
            <Route path="/v3/*" element={<Navigate to="/" replace />} />
            <Route path="/v3" element={<Navigate to="/" replace />} />
            <Route path="/demo" element={<Navigate to="/" replace />} />
            <Route path="/ingresar" element={<Navigate to="/login" replace />} />
            <Route path="/registro" element={<Navigate to="/arbitro/perfil?nuevo=1" replace />} />
            <Route path="/organizador/partido/:id" element={<Navigate to="/organizador" replace />} />
            <Route path="/necesito-arbitro" element={<Navigate to="/" replace />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </IonRouterOutlet>
        </IonReactRouter>
      </V3Provider>
    </AppProvider>
  </IonApp>
);

export default App;
