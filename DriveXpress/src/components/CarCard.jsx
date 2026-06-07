import './CarCard.css';

function CarCard({ car }) {
  const handleBooking = () => {
    alert(`${car.name} ke liye payment process start ho raha hai... (Pay ₹${car.price})`);
  };

  return (
    <div className="car-card">
      <div className="image-container">
        <img src={car.image} alt={car.name} className="car-image" />
      </div>
      <div className="car-info">
        <h3>{car.name}</h3>
        <div className="price-tag">
          <span className="amount">₹{car.price}</span>
          <span className="unit"> / hour</span>
        </div>
        <button className="book-btn" onClick={handleBooking}>
          Book & Pay Now
        </button>
      </div>
    </div>
  );
}

export default CarCard;