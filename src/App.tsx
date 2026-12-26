import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Navigate, Route } from 'react-router-dom';

import { V3Provider } from './context/V3Context';
import Home from './pages/Home';
import Login from './pages/Login';
import Sponsors from './pages/Sponsors';
import AdminCatalogo from './pages/v3/AdminCatalogo';
import AdminJornadaDetalle from './pages/v3/AdminJornadaDetalle';
import AdminJornadaNueva from './pages/v3/AdminJornadaNueva';
import AdminJornadas from './pages/v3/AdminJornadas';
import AdminJornadasListado from './pages/v3/AdminJornadasListado';
import AdminSedes from './pages/v3/AdminSedes';
import AdminTorneos from './pages/v3/AdminTorneos';
import AdminUsuarios from './pages/v3/AdminUsuarios';
import ArbitroCalificaciones from './pages/v3/ArbitroCalificaciones';
import ArbitroDisponibles from './pages/v3/ArbitroDisponibles';
import ArbitroHome from './pages/v3/ArbitroHome';
import ArbitroPerfil from './pages/v3/ArbitroPerfil';
import JornadaPublica from './pages/v3/JornadaPublica';
import OrganizadorHome from './pages/v3/OrganizadorHome';
import OrganizadorPerfil from './pages/v3/OrganizadorPerfil';
import PublicarJornada from './pages/v3/PublicarJornada';
import Terminos from './pages/v3/Terminos';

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
import './theme/v3.css';

setupIonicReact({ mode: 'md' });

const App: React.FC = () => (
  <IonApp>
    <V3Provider>
      <IonReactRouter>
        <IonRouterOutlet>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/sponsors" element={<Sponsors />} />
          <Route path="/publicar" element={<PublicarJornada />} />
          <Route path="/terminos" element={<Terminos />} />

          <Route path="/admin" element={<AdminJornadas />} />
          <Route path="/admin/jornadas" element={<AdminJornadasListado />} />
          <Route path="/admin/nueva" element={<AdminJornadaNueva />} />
          <Route path="/admin/jornada/:id" element={<AdminJornadaDetalle />} />
          <Route path="/admin/arbitros" element={<Navigate to="/admin/usuarios?tipo=arbitros" replace />} />
          <Route path="/admin/organizadores" element={<Navigate to="/admin/usuarios?tipo=organizaciones" replace />} />
          <Route path="/admin/usuarios" element={<AdminUsuarios />} />
          <Route path="/admin/postulaciones" element={<Navigate to="/admin/jornadas" replace />} />
          <Route path="/admin/catalogo" element={<AdminCatalogo />} />
          <Route path="/admin/sedes" element={<AdminSedes />} />
          <Route path="/admin/torneos" element={<AdminTorneos />} />

          <Route path="/arbitro" element={<ArbitroHome />} />
          <Route path="/arbitro/calificaciones" element={<ArbitroCalificaciones />} />
          <Route path="/arbitro/disponibles" element={<ArbitroDisponibles />} />
          <Route path="/arbitro/perfil" element={<ArbitroPerfil />} />

          <Route path="/organizador" element={<OrganizadorHome />} />
          <Route path="/organizador/nueva" element={<PublicarJornada />} />
          <Route path="/organizador/perfil" element={<OrganizadorPerfil />} />

          <Route path="/j/:codigo" element={<JornadaPublica />} />

          {/* Rutas anteriores -> sistema unificado */}
          <Route path="/v3/*" element={<Navigate to="/" replace />} />
          <Route path="/v3" element={<Navigate to="/" replace />} />
          <Route path="/demo" element={<Navigate to="/" replace />} />
          <Route path="/ingresar" element={<Navigate to="/login" replace />} />
          <Route path="/registro" element={<Navigate to="/login?modo=arbitro" replace />} />
          <Route path="/necesito-arbitro" element={<Navigate to="/publicar" replace />} />
          <Route path="/organizador/partido/:id" element={<Navigate to="/organizador" replace />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </IonRouterOutlet>
      </IonReactRouter>
    </V3Provider>
  </IonApp>
);

export default App;
