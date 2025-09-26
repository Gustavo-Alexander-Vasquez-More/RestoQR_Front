import { BrowserRouter as Router } from 'react-router-dom';
import RouterComponent from './routes/router';
import { ApiProvider } from './utils/ApiContext';
import { CartProvider } from './utils/CartContext';

function App() {
  return (
    <ApiProvider>
      <CartProvider>
        <Router>
          <RouterComponent />
        </Router>
      </CartProvider>
    </ApiProvider>
  );
}

export default App;