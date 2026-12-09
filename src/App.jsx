import { ToastContainer } from './components/common/ToastContainer';
import { AppProvider } from './context/AppContext';
import { AppRouter } from './routes/AppRouter';

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
      <ToastContainer />
    </AppProvider>
  );
}
