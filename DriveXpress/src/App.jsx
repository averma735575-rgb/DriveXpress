import { useState } from 'react';
import Navbar from './components/Navbar';
import CarCard from './components/CarCard';
import './App.css';

function App() {
 const [cars] = useState([
    {
      id: 1,
      name: "Mahindra Thar (4x4)",
      price: 400,
      image: "https://images.unsplash.com/photo-1631541909061-71e349d1f203?auto=format&fit=crop&w=500&q=80"
    },
    {
      id: 2,
      name: "Hyundai Creta",
      price: 250,
      image: "https://images.unsplash.com/photo-1619551734325-81aaf323686c?auto=format&fit=crop&w=500&q=80"
    },
    {
      id: 3,
      name: "Maruti Swift",
      price: 150,
      image: "https://images.unsplash.com/photo-1609521263047-f8f205293f24?auto=format&fit=crop&w=500&q=80"
    },
    {
      id: 4,
      name: "Tata Nexon Ev",
      price: 300,
      image: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=500&q=80"
    }
  ]);

  return (
    <div className="app-container">
      <Navbar />
      <main className="main-content">
        <div className="hero-section">
          <h1>Apni Pasand Ki Car Rent Karein!</h1>
          <p>No Hidden Charges. Free Cancellation. Rapido Jaisa Seamless Experience.</p>
        </div>
        <div className="car-grid">
          {cars.map((car) => (
            <CarCard key={car.id} car={car} />
          ))}
        </div>
      </main>
    </div>
  );
}

export default App;