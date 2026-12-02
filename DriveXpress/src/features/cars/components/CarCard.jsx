import './CarCard.css';
import CarImage from './CarImage';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { API } from '../../../services/api';

function CarCard({ car, onBook }) {
  const navigate=useNavigate();const [saved,setSaved]=useState(false);const [message,setMessage]=useState('');
  const fillCarImage = ['Hyundai i20', 'Maruti Suzuki Baleno'].includes(car.name);
  useEffect(()=>{const token=localStorage.getItem('token')||sessionStorage.getItem('token');if(!token)return;fetch(`${API}/account/wishlist`,{headers:{Authorization:`Bearer ${token}`}}).then(r=>r.ok?r.json():[]).then(list=>setSaved(list.some(item=>item._id===car._id))).catch(()=>{});},[car._id]);
  const toggleWishlist=async()=>{const token=localStorage.getItem('token')||sessionStorage.getItem('token');if(!token){navigate('/login');return;}try{const response=await fetch(`${API}/account/wishlist/${car._id}`,{method:saved?'DELETE':'PUT',headers:{Authorization:`Bearer ${token}`}});if(!response.ok)throw new Error('Could not update wishlist.');setSaved(!saved);setMessage(saved?'Removed from wishlist':'Saved to wishlist');}catch(e){setMessage(e.message);}};

  return <article className="car-card">
    <div className="car-image-wrap">
      <CarImage className={fillCarImage ? 'car-image--filled' : undefined} src={car.image} alt={car.name} />
      <span>{car.category}</span>
      <button className={`car-favorite${saved?' saved':''}`} type="button" aria-label={saved?'Remove from wishlist':'Save to wishlist'} onClick={toggleWishlist}>{saved?'♥':'♡'}</button>
    </div>
    <div className="car-body">
      <h3>{car.name}</h3>
      <div className="features"><span>✓ Instant booking</span><span>✓ Sanitized</span></div>
      {message&&<small className="car-favorite-message" role="status">{message}</small>}
      <div className="card-footer">
        <p><strong>₹{car.price}</strong><small>/hour</small></p>
        <button onClick={() => onBook(car)}>Check availability</button>
      </div>
    </div>
  </article>;
}

export default CarCard;
