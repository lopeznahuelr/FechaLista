import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Navigate, Route } from 'react-router-dom';

import { AppProvider } from './context/AppContext';
import { V3Provider } from './context/V3Context';
import ArbitroPanel from './pages/ArbitroPanel';
import Demo from './pages/Demo';
import Home from './pages/Home';
import Ingresar from './pages/Ingresar';
import Organizador from './pages/Organizador';
import PartidoOrganizador from './pages/PartidoOrganizador';
import Registro from './pages/Registro';
import AdminArbitros from './pages/v3/AdminArbitros';
import AdminJornadaDetalle from './pages/v3/AdminJornadaDetalle';
import AdminJornadaNueva from './pages/v3/AdminJornadaNueva';
import AdminJornadas from './pages/v3/AdminJornadas';
import ArbitroHome from './pages/v3/ArbitroHome';
import ArbitroPerfil from './pages/v3/ArbitroPerfil';
import JornadaPublica from './pages/v3/JornadaPublica';
import V3Home from './pages/v3/V3Home';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/* Theme variables */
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
            {/* Plataforma v3 */}
            <Route path="/v3" element={<V3Home />} />
            <Route path="/v3/admin" element={<AdminJornadas />} />
            <Route path="/v3/admin/nueva" element={<AdminJornadaNueva />} />
            <Route path="/v3/admin/jornada/:id" element={<AdminJornadaDetalle />} />
            <Route path="/v3/admin/arbitros" element={<AdminArbitros />} />
            <Route path="/v3/arbitro" element={<ArbitroHome />} />
            <Route path="/v3/arbitro/perfil" element={<ArbitroPerfil />} />
            <Route path="/v3/j/:codigo" element={<JornadaPublica />} />

            {/* POC 2.0 (demo para el pitch) */}
            <Route path="/registro" element={<Registro />} />
            <Route path="/ingresar" element={<Ingresar />} />
            <Route path="/organizador" element={<Organizador />} />
            <Route path="/organizador/partido/:id" element={<PartidoOrganizador />} />
            <Route path="/arbitro" element={<ArbitroPanel />} />
            <Route path="/demo" element={<Demo />} />
            <Route path="/necesito-arbitro" element={<Navigate to="/organizador" replace />} />
            <Route path="/" element={<Home />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </IonRouterOutlet>
        </IonReactRouter>
      </V3Provider>
    </AppProvider>
  </IonApp>
);

export default App;
