
import React from "react";
import { Link } from "react-router-dom";

export default function Home(){
  return (
    <div className="home-container">
      <h1>Welcome to Our E-Commerce Store</h1>
      <p>Discover Sarees, Laptops, Footwear & more at best prices!</p>
      <Link to="/products"><button className="start-btn">Start Shopping →</button></Link>
    </div>
  );
}
