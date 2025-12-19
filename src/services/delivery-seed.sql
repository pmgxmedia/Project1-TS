-- Seed data for Delivery Hub Testing
-- Run this after the schema is created

-- ============================================
-- SAMPLE CONTRACTORS
-- ============================================

-- Replace YOUR_STORE_ID with actual store UUID
DO $$
DECLARE
  v_store_id UUID := 'YOUR_STORE_ID'; -- UPDATE THIS
BEGIN

-- Insert sample contractors
INSERT INTO delivery_contractors (store_id, name, type, phone, email, rating, total_jobs, completed_jobs, active_jobs, status, vehicle_info) VALUES
  (v_store_id, 'Lisa Courier', 'motorcycle', '+27 82 345 6789', 'lisa@example.com', 4.8, 250, 247, 3, 'available', 
   '{"plate": "CA 123-456", "model": "Honda CBR", "color": "Red"}'::jsonb),
  
  (v_store_id, 'John Rider', 'bike', '+27 81 234 5678', 'john@example.com', 4.9, 315, 312, 3, 'available',
   '{"plate": "N/A", "model": "Mountain Bike", "color": "Blue"}'::jsonb),
  
  (v_store_id, 'Mike Driver', 'car', '+27 83 456 7890', 'mike@example.com', 4.7, 192, 189, 3, 'busy',
   '{"plate": "CA 789-012", "model": "Toyota Corolla", "color": "Silver"}'::jsonb),
  
  (v_store_id, 'Sarah Transport', 'van', '+27 84 567 8901', 'sarah@example.com', 4.6, 156, 156, 0, 'offline',
   '{"plate": "CA 345-678", "model": "Ford Transit", "color": "White"}'::jsonb),
  
  (v_store_id, 'Tom Express', 'motorcycle', '+27 85 678 9012', 'tom@example.com', 4.85, 201, 198, 3, 'available',
   '{"plate": "CA 901-234", "model": "Yamaha R1", "color": "Black"}'::jsonb),
  
  (v_store_id, 'Emma Wheels', 'bike', '+27 86 789 0123', 'emma@example.com', 4.75, 143, 140, 3, 'available',
   '{"plate": "N/A", "model": "Road Bike", "color": "Green"}'::jsonb);

-- ============================================
-- SAMPLE DELIVERY JOBS
-- ============================================

-- Active Jobs
INSERT INTO delivery_jobs (
  store_id, customer_name, customer_phone, customer_email,
  pickup_address, delivery_address, status, priority,
  distance_km, estimated_time_minutes, delivery_fee, payment_status, notes
) VALUES
  -- Pending Jobs
  (v_store_id, 'David Brown', '+27 81 234 5678', 'david@example.com',
   '789 Long St, Cape Town', '321 Beach Rd, Camps Bay', 'pending', 'normal',
   8.7, 35, 65.00, 'pending', 'Please call on arrival'),
  
  (v_store_id, 'Rachel Green', '+27 82 345 6789', 'rachel@example.com',
   '456 Main Rd, Observatory', '123 High St, Rondebosch', 'pending', 'high',
   4.2, 20, 45.00, 'pending', 'Fragile items - handle with care'),
  
  (v_store_id, 'Peter Parker', '+27 83 456 7890', 'peter@example.com',
   '111 Station St, Cape Town', '222 Garden Rd, Newlands', 'pending', 'urgent',
   6.5, 28, 75.00, 'pending', 'Urgent delivery - customer waiting'),
  
  -- Assigned/In Progress Jobs
  (v_store_id, 'Sarah Johnson', '+27 82 345 6789', 'sarah@example.com',
   '123 Market St, Cape Town', '456 Oak Ave, Woodstock', 'in_transit', 'normal',
   5.2, 25, 45.00, 'paid', 'Gate code: 1234'),
  
  (v_store_id, 'Michael Scott', '+27 84 567 8901', 'michael@example.com',
   '789 Business Park, Cape Town', '101 Office Tower, CBD', 'picked_up', 'high',
   3.8, 18, 40.00, 'paid', 'Deliver to reception'),
  
  (v_store_id, 'Angela Martin', '+27 85 678 9012', 'angela@example.com',
   '555 Shopping Mall, Canal Walk', '888 Residential Complex, Century City', 'assigned', 'normal',
   2.1, 12, 35.00, 'pending', 'Unit 4B - intercom access');

-- Completed Jobs (from today)
INSERT INTO delivery_jobs (
  store_id, customer_name, customer_phone, customer_email,
  pickup_address, delivery_address, status, priority,
  distance_km, estimated_time_minutes, delivery_fee, payment_status,
  created_at, delivered_at
) VALUES
  (v_store_id, 'Emily Wilson', '+27 83 456 7890', 'emily@example.com',
   '555 Main Rd, Observatory', '222 High St, Rondebosch', 'delivered', 'normal',
   3.5, 18, 38.00, 'paid',
   NOW() - INTERVAL '4 hours', NOW() - INTERVAL '3 hours 30 minutes'),
  
  (v_store_id, 'James Bond', '+27 82 007 0077', 'james@example.com',
   '007 Secret Rd, Cape Town', '008 Covert Ave, Claremont', 'delivered', 'urgent',
   7.2, 30, 80.00, 'paid',
   NOW() - INTERVAL '3 hours', NOW() - INTERVAL '2 hours 25 minutes'),
  
  (v_store_id, 'Tony Stark', '+27 83 100 1000', 'tony@example.com',
   '1 Stark Tower, Waterfront', '2 Pepper Lane, Green Point', 'delivered', 'high',
   4.8, 22, 55.00, 'paid',
   NOW() - INTERVAL '2 hours', NOW() - INTERVAL '1 hour 35 minutes'),
  
  (v_store_id, 'Bruce Wayne', '+27 84 900 9000', 'bruce@example.com',
   '1 Wayne Manor, Constantia', '2 Gotham St, Bishopscourt', 'delivered', 'normal',
   9.3, 38, 70.00, 'paid',
   NOW() - INTERVAL '5 hours', NOW() - INTERVAL '4 hours 15 minutes'),
  
  (v_store_id, 'Diana Prince', '+27 85 200 2000', 'diana@example.com',
   '1 Amazon Ave, Gardens', '2 Paradise Island, Sea Point', 'delivered', 'normal',
   5.5, 24, 50.00, 'paid',
   NOW() - INTERVAL '1 hour', NOW() - INTERVAL '35 minutes');

-- ============================================
-- SAMPLE TRACKING EVENTS
-- ============================================

-- Get the job IDs for adding tracking events
DO $track$
DECLARE
  v_job_record RECORD;
BEGIN
  -- Add tracking for in_transit job
  FOR v_job_record IN 
    SELECT id, contractor_id FROM delivery_jobs 
    WHERE status = 'in_transit' AND store_id = v_store_id 
    LIMIT 1
  LOOP
    INSERT INTO delivery_tracking_events (job_id, contractor_id, event_type, status, notes) VALUES
      (v_job_record.id, v_job_record.contractor_id, 'job_created', 'pending', 'Job created'),
      (v_job_record.id, v_job_record.contractor_id, 'job_assigned', 'assigned', 'Assigned to contractor'),
      (v_job_record.id, v_job_record.contractor_id, 'job_accepted', 'accepted', 'Contractor accepted'),
      (v_job_record.id, v_job_record.contractor_id, 'pickup_started', 'pickup_started', 'En route to pickup'),
      (v_job_record.id, v_job_record.contractor_id, 'picked_up', 'picked_up', 'Package collected'),
      (v_job_record.id, v_job_record.contractor_id, 'status_update', 'in_transit', 'On the way to delivery');
  END LOOP;
  
  -- Add tracking for picked_up job
  FOR v_job_record IN 
    SELECT id, contractor_id FROM delivery_jobs 
    WHERE status = 'picked_up' AND store_id = v_store_id 
    LIMIT 1
  LOOP
    INSERT INTO delivery_tracking_events (job_id, contractor_id, event_type, status, notes) VALUES
      (v_job_record.id, v_job_record.contractor_id, 'job_created', 'pending', 'Job created'),
      (v_job_record.id, v_job_record.contractor_id, 'job_assigned', 'assigned', 'Assigned to contractor'),
      (v_job_record.id, v_job_record.contractor_id, 'job_accepted', 'accepted', 'Contractor accepted'),
      (v_job_record.id, v_job_record.contractor_id, 'pickup_started', 'pickup_started', 'En route to pickup'),
      (v_job_record.id, v_job_record.contractor_id, 'status_update', 'picked_up', 'Package collected');
  END LOOP;
END $track$;

-- ============================================
-- SAMPLE CONTRACTOR RATINGS
-- ============================================

-- Get contractor IDs and add sample ratings
DO $ratings$
DECLARE
  v_contractor_record RECORD;
  v_job_id UUID;
BEGIN
  FOR v_contractor_record IN 
    SELECT id FROM delivery_contractors 
    WHERE store_id = v_store_id AND completed_jobs > 0
  LOOP
    -- Get a delivered job for this contractor
    SELECT id INTO v_job_id 
    FROM delivery_jobs 
    WHERE contractor_id = v_contractor_record.id 
      AND status = 'delivered' 
      AND store_id = v_store_id
    LIMIT 1;
    
    IF v_job_id IS NOT NULL THEN
      -- Add sample ratings
      INSERT INTO delivery_contractor_ratings (
        job_id, contractor_id, store_id, rating, review,
        speed_rating, professionalism_rating, communication_rating
      ) VALUES
        (v_job_id, v_contractor_record.id, v_store_id, 5, 
         'Excellent service! Very professional and fast delivery.', 5, 5, 5),
        (v_job_id, v_contractor_record.id, v_store_id, 4,
         'Good delivery, arrived on time.', 4, 4, 4),
        (v_job_id, v_contractor_record.id, v_store_id, 5,
         'Outstanding! Will request again.', 5, 5, 5);
    END IF;
  END LOOP;
END $ratings$;

-- ============================================
-- SAMPLE DELIVERY ZONES
-- ============================================

INSERT INTO delivery_zones (store_id, name, polygon, base_fee, per_km_fee, min_order_amount, max_delivery_time_minutes, is_active) VALUES
  -- City Bowl
  (v_store_id, 'City Bowl', 
   '[{"lat": -33.925, "lng": 18.424}, {"lat": -33.925, "lng": 18.434}, {"lat": -33.935, "lng": 18.434}, {"lat": -33.935, "lng": 18.424}]'::jsonb,
   30.00, 5.00, 100.00, 30, true),
  
  -- Atlantic Seaboard
  (v_store_id, 'Atlantic Seaboard',
   '[{"lat": -33.935, "lng": 18.375}, {"lat": -33.935, "lng": 18.405}, {"lat": -33.955, "lng": 18.405}, {"lat": -33.955, "lng": 18.375}]'::jsonb,
   40.00, 6.00, 150.00, 45, true),
  
  -- Southern Suburbs
  (v_store_id, 'Southern Suburbs',
   '[{"lat": -33.955, "lng": 18.455}, {"lat": -33.955, "lng": 18.485}, {"lat": -33.985, "lng": 18.485}, {"lat": -33.985, "lng": 18.455}]'::jsonb,
   35.00, 5.50, 120.00, 40, true);

END $$;

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- Verify data was inserted
SELECT 'Contractors:' as type, COUNT(*) as count FROM delivery_contractors WHERE store_id = 'YOUR_STORE_ID'
UNION ALL
SELECT 'Jobs:', COUNT(*) FROM delivery_jobs WHERE store_id = 'YOUR_STORE_ID'
UNION ALL
SELECT 'Active Jobs:', COUNT(*) FROM delivery_jobs WHERE store_id = 'YOUR_STORE_ID' AND status IN ('pending', 'assigned', 'accepted', 'picked_up', 'in_transit')
UNION ALL
SELECT 'Completed Jobs:', COUNT(*) FROM delivery_jobs WHERE store_id = 'YOUR_STORE_ID' AND status = 'delivered'
UNION ALL
SELECT 'Tracking Events:', COUNT(*) FROM delivery_tracking_events
UNION ALL
SELECT 'Ratings:', COUNT(*) FROM delivery_contractor_ratings WHERE store_id = 'YOUR_STORE_ID'
UNION ALL
SELECT 'Zones:', COUNT(*) FROM delivery_zones WHERE store_id = 'YOUR_STORE_ID';

-- View sample data
SELECT job_number, customer_name, status, delivery_fee, created_at 
FROM delivery_jobs 
WHERE store_id = 'YOUR_STORE_ID'
ORDER BY created_at DESC 
LIMIT 10;

SELECT name, type, rating, completed_jobs, active_jobs, status 
FROM delivery_contractors 
WHERE store_id = 'YOUR_STORE_ID'
ORDER BY rating DESC;
