# 🎨 Room Types CMS Implementation Guide

## Overview
This guide provides a complete implementation for a Content Management System (CMS) that allows hotel owners to manage room types with images, descriptions, and details that automatically sync between the admin platform and public website.

---

## 📋 Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Database Changes](#database-changes)
3. [Backend Implementation](#backend-implementation)
4. [Admin Platform Updates](#admin-platform-updates)
5. [Public Website Integration](#public-website-integration)
6. [Testing & Deployment](#testing--deployment)

---

## 🏗️ Architecture Overview

```
┌─────────────────────┐         ┌──────────────────┐         ┌─────────────────────┐
│  Admin Platform     │────────▶│   Backend API    │◀────────│  Public Website     │
│  (React)            │  POST   │   (Spring Boot)  │   GET   │  (EJS/Node.js)      │
│  Port: 3000         │  /api   │   Port: 8080     │  /api   │  Port: 5000         │
└─────────────────────┘         └──────────────────┘         └─────────────────────┘
                                         │
                                         ▼
                                  ┌──────────────┐
                                  │  PostgreSQL  │
                                  │  Database    │
                                  └──────────────┘
```

---

## 💾 Database Changes

### Step 1: Add Image & Description Fields

Run this SQL migration in your PostgreSQL database:

```sql
-- Migration: V11__add_room_type_images_and_description.sql

ALTER TABLE room_types 
ADD COLUMN IF NOT EXISTS images TEXT[], -- Array of image URLs
ADD COLUMN IF NOT EXISTS description TEXT, -- Rich text description
ADD COLUMN IF NOT EXISTS featured_image TEXT; -- Main display image

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_room_types_active ON room_types(active);

-- Update existing room types with default values
UPDATE room_types 
SET images = ARRAY[]::TEXT[], 
    description = 'Comfortable and well-equipped room with modern amenities.',
    featured_image = NULL
WHERE images IS NULL;
```

### Step 2: Verify Schema

```sql
-- Check the updated schema
\d room_types

-- Expected columns:
-- id, name, capacity, base_rate, sort_order, active, amenities_json, 
-- images, description, featured_image, created_at, updated_at
```

---

## 🔧 Backend Implementation

### Step 1: Update RoomType Entity

**File:** `Backend-Hotel/src/main/java/.../RoomTypeEntity.java`

```java
@Entity
@Table(name = "room_types")
public class RoomTypeEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    private String name;
    private Integer capacity;
    
    @Column(name = "base_rate")
    private Double baseRate;
    
    @Column(name = "sort_order")
    private Integer sortOrder;
    
    private Boolean active;
    
    @Column(name = "amenities_json", columnDefinition = "TEXT")
    private String amenitiesJson;
    
    // NEW FIELDS
    @Column(name = "images", columnDefinition = "TEXT[]")
    private String[] images;
    
    @Column(name = "description", columnDefinition = "TEXT")
    private String description;
    
    @Column(name = "featured_image")
    private String featuredImage;
    
    // Getters and Setters
    public String[] getImages() { return images; }
    public void setImages(String[] images) { this.images = images; }
    
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    
    public String getFeaturedImage() { return featuredImage; }
    public void setFeaturedImage(String featuredImage) { this.featuredImage = featuredImage; }
}
```

### Step 2: Update RoomType DTO

**File:** `Backend-Hotel/src/main/java/.../RoomTypeDTO.java`

```java
public class RoomTypeDTO {
    private Long id;
    private String name;
    private Integer capacity;
    private Double baseRate;
    private Integer sortOrder;
    private Boolean active;
    private String amenitiesJson;
    
    // NEW FIELDS
    private String[] images;
    private String description;
    private String featuredImage;
    
    // Getters and Setters
    public String[] getImages() { return images; }
    public void setImages(String[] images) { this.images = images; }
    
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    
    public String getFeaturedImage() { return featuredImage; }
    public void setFeaturedImage(String featuredImage) { this.featuredImage = featuredImage; }
}
```

### Step 3: Create Image Upload Controller

**File:** `Backend-Hotel/src/main/java/.../ImageUploadController.java`

```java
@RestController
@RequestMapping("/api/admin/images")
@CrossOrigin(origins = "*")
public class ImageUploadController {
    
    private static final String UPLOAD_DIR = "uploads/room-types/";
    
    @PostMapping("/upload")
    public ResponseEntity<?> uploadImage(@RequestParam("file") MultipartFile file) {
        try {
            // Validate file
            if (file.isEmpty()) {
                return ResponseEntity.badRequest().body("File is empty");
            }
            
            // Check file type
            String contentType = file.getContentType();
            if (contentType == null || !contentType.startsWith("image/")) {
                return ResponseEntity.badRequest().body("Only image files are allowed");
            }
            
            // Generate unique filename
            String originalFilename = file.getOriginalFilename();
            String extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            String filename = UUID.randomUUID().toString() + extension;
            
            // Create upload directory if not exists
            Path uploadPath = Paths.get(UPLOAD_DIR);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }
            
            // Save file
            Path filePath = uploadPath.resolve(filename);
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);
            
            // Return URL
            String imageUrl = "/uploads/room-types/" + filename;
            Map<String, String> response = new HashMap<>();
            response.put("url", imageUrl);
            response.put("filename", filename);
            
            return ResponseEntity.ok(response);
            
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Failed to upload image: " + e.getMessage());
        }
    }
    
    @DeleteMapping("/delete")
    public ResponseEntity<?> deleteImage(@RequestParam("filename") String filename) {
        try {
            Path filePath = Paths.get(UPLOAD_DIR + filename);
            Files.deleteIfExists(filePath);
            return ResponseEntity.ok("Image deleted successfully");
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Failed to delete image: " + e.getMessage());
        }
    }
}
```

### Step 4: Configure Static Resources

**File:** `Backend-Hotel/src/main/java/.../WebConfig.java`

```java
@Configuration
public class WebConfig implements WebMvcConfigurer {
    
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations("file:uploads/");
    }
    
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOrigins("http://localhost:3000", "http://localhost:5000")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true);
    }
}
```

### Step 5: Update Room Type Controller

**File:** `Backend-Hotel/src/main/java/.../AdminRoomTypeController.java`

```java
@RestController
@RequestMapping("/api/admin/room-types")
public class AdminRoomTypeController {
    
    @Autowired
    private RoomTypeRepository roomTypeRepository;
    
    @PostMapping
    public ResponseEntity<RoomTypeDTO> createRoomType(@RequestBody RoomTypeDTO dto) {
        RoomTypeEntity entity = new RoomTypeEntity();
        entity.setName(dto.getName());
        entity.setCapacity(dto.getCapacity());
        entity.setBaseRate(dto.getBaseRate());
        entity.setSortOrder(dto.getSortOrder());
        entity.setActive(dto.getActive());
        entity.setAmenitiesJson(dto.getAmenitiesJson());
        entity.setImages(dto.getImages());
        entity.setDescription(dto.getDescription());
        entity.setFeaturedImage(dto.getFeaturedImage());
        
        RoomTypeEntity saved = roomTypeRepository.save(entity);
        return ResponseEntity.ok(toDTO(saved));
    }
    
    @PutMapping("/{id}")
    public ResponseEntity<RoomTypeDTO> updateRoomType(
            @PathVariable Long id, 
            @RequestBody RoomTypeDTO dto) {
        
        RoomTypeEntity entity = roomTypeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Room type not found"));
        
        entity.setName(dto.getName());
        entity.setCapacity(dto.getCapacity());
        entity.setBaseRate(dto.getBaseRate());
        entity.setSortOrder(dto.getSortOrder());
        entity.setActive(dto.getActive());
        entity.setAmenitiesJson(dto.getAmenitiesJson());
        entity.setImages(dto.getImages());
        entity.setDescription(dto.getDescription());
        entity.setFeaturedImage(dto.getFeaturedImage());
        
        RoomTypeEntity saved = roomTypeRepository.save(entity);
        return ResponseEntity.ok(toDTO(saved));
    }
    
    private RoomTypeDTO toDTO(RoomTypeEntity entity) {
        RoomTypeDTO dto = new RoomTypeDTO();
        dto.setId(entity.getId());
        dto.setName(entity.getName());
        dto.setCapacity(entity.getCapacity());
        dto.setBaseRate(entity.getBaseRate());
        dto.setSortOrder(entity.getSortOrder());
        dto.setActive(entity.getActive());
        dto.setAmenitiesJson(entity.getAmenitiesJson());
        dto.setImages(entity.getImages());
        dto.setDescription(entity.getDescription());
        dto.setFeaturedImage(entity.getFeaturedImage());
        return dto;
    }
}
```

---

## 🎨 Admin Platform Updates

### Step 1: Install Required Dependencies

```bash
cd /Users/gloriadjonret/Documents/Admin-platform
npm install react-quill axios
```

### Step 2: Update RoomTypes Component

The ImageUploader component has already been created. Now integrate it into RoomTypes.js:

**File:** `Admin-platform/src/features/room-types/RoomTypes.js`

Add these imports at the top:
```javascript
import ImageUploader from './components/ImageUploader';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
```

Add to state:
```javascript
const [images, setImages] = useState([]);
const [description, setDescription] = useState('');
```

Add to the modal form (after amenities section):
```javascript
{/* Description Editor */}
<div className="form-group" style={{ marginBottom: '24px' }}>
  <label style={{
    fontSize: '13px',
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: '8px',
    display: 'block',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  }}>
    Description
  </label>
  <ReactQuill 
    value={description}
    onChange={setDescription}
    placeholder="Describe this room type..."
    style={{ 
      borderRadius: '10px',
      border: '2px solid #e2e8f0'
    }}
  />
</div>

{/* Image Uploader */}
<ImageUploader 
  images={images}
  onChange={setImages}
  maxImages={10}
/>
```

### Step 3: Update Save Function

Modify the `saveRoomType` function to upload images first:

```javascript
const saveRoomType = async () => {
  // ... existing validation ...
  
  try {
    setIsSubmitting(true);
    
    // Upload images to backend
    const imageUrls = await uploadImages(images);
    
    const payload = {
      name: currentRoomType.name,
      capacity: parseInt(currentRoomType.capacity),
      baseRate: parseFloat(currentRoomType.baseRate),
      sortOrder: parseInt(currentRoomType.sortOrder || 0),
      active: currentRoomType.active,
      amenitiesJson: currentRoomType.amenitiesJson,
      images: imageUrls,
      description: description,
      featuredImage: imageUrls[0] || null
    };
    
    // ... rest of save logic ...
  } catch (error) {
    console.error('Error saving room type:', error);
  }
};

const uploadImages = async (images) => {
  const uploadedUrls = [];
  
  for (const image of images) {
    if (image.url.startsWith('data:')) {
      // New image - upload to server
      const formData = new FormData();
      formData.append('file', image.file);
      
      const response = await axios.post(
        `${BACKEND_URL}/api/admin/images/upload`,
        formData,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      
      uploadedUrls.push(response.data.url);
    } else {
      // Existing image - keep URL
      uploadedUrls.push(image.url);
    }
  }
  
  return uploadedUrls;
};
```

---

## 🌐 Public Website Integration

### Step 1: Create Room Types API Route

**File:** `Hotel_process 2/src/routes/roomTypeRoutes.js`

```javascript
const express = require('express');
const router = express.Router();
const axios = require('axios');

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8080';

// Get all room types
router.get('/api/room-types', async (req, res) => {
  try {
    const response = await axios.get(`${BACKEND_URL}/api/public/room-types`);
    res.json(response.data);
  } catch (error) {
    console.error('Error fetching room types:', error);
    res.status(500).json({ error: 'Failed to fetch room types' });
  }
});

module.exports = router;
```

### Step 2: Update Homepage to Display Dynamic Room Types

**File:** `Hotel_process 2/views/pages/index.ejs`

Replace the hardcoded rooms section (around line 311-484) with:

```html
<section class="rooms">
  <div class="container top">
    <div class="heading">
      <h1>EXPLORE</h1>
      <h2>Our Rooms</h2>
      <p>Discover our carefully curated selection of rooms designed for your comfort and convenience.</p>
    </div>
    
    <div class="content mtop">
      <div class="owl-carousel owl-carousel1 owl-theme" id="roomsCarousel">
        <!-- Rooms will be loaded dynamically via JavaScript -->
      </div>
    </div>
  </div>        
</section>

<script>
  // Load room types dynamically
  async function loadRoomTypes() {
    try {
      const response = await fetch('<%= process.env.BACKEND_URL || "http://localhost:8080" %>/api/public/room-types');
      const roomTypes = await response.json();
      
      const carousel = document.getElementById('roomsCarousel');
      
      roomTypes.forEach(room => {
        const amenities = JSON.parse(room.amenitiesJson || '{"equipment":[],"amenities":[]}');
        const featuredImage = room.featuredImage || room.images?.[0] || '/images/room-1.jpg';
        
        const roomCard = `
          <div class="item">
            <div class="image">
              <img src="${featuredImage}" alt="${room.name}">
            </div>
            <div class="text">
              <h2>${room.name}</h2>
              <div class="rate flex">
                <i class="fa fa-star"></i>
                <i class="fa fa-star"></i>
                <i class="fa fa-star"></i>
                <i class="fa fa-star"></i>
                <i class="fa fa-star"></i>
              </div>
              <p>${room.description || 'Comfortable and well-equipped room with modern amenities.'}</p>
              <div class="amenities-preview" style="margin: 10px 0; font-size: 13px; color: #666;">
                ${amenities.equipment.slice(0, 3).map(item => `<span>✓ ${item}</span>`).join(' · ')}
              </div>
              <div class="button flex">
                <a href="/BookNow"><button class="primary-btn">Book Now</button></a>
                <h3>${room.baseRate.toLocaleString()} FCFA <span><br> Per Night</span></h3>
              </div>
            </div>
          </div>
        `;
        
        carousel.innerHTML += roomCard;
      });
      
      // Reinitialize Owl Carousel
      $('.owl-carousel1').owlCarousel({
        loop: true,
        margin: 40,
        nav: true,
        dots: false,
        responsive: {
          0: { items: 1 },
          768: { items: 2 },
          1024: { items: 3 }
        }
      });
      
    } catch (error) {
      console.error('Error loading room types:', error);
    }
  }
  
  // Load on page ready
  document.addEventListener('DOMContentLoaded', loadRoomTypes);
</script>
```

### Step 3: Create Room Details Page

**File:** `Hotel_process 2/views/pages/room-details.ejs`

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <%- include("../partials/head") %>
    <title>Room Details - Hotel Le Process</title>
    <style>
        .room-details-container {
            max-width: 1200px;
            margin: 50px auto;
            padding: 20px;
        }
        
        .room-gallery {
            display: grid;
            grid-template-columns: 2fr 1fr;
            gap: 10px;
            margin-bottom: 30px;
        }
        
        .main-image {
            grid-row: span 2;
        }
        
        .main-image img, .gallery-image img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: 10px;
            cursor: pointer;
        }
        
        .main-image img {
            height: 500px;
        }
        
        .gallery-image img {
            height: 245px;
        }
        
        .room-info {
            display: grid;
            grid-template-columns: 2fr 1fr;
            gap: 30px;
        }
        
        .amenities-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 15px;
            margin-top: 20px;
        }
        
        .amenity-item {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px;
            background: #f8f9fa;
            border-radius: 8px;
        }
        
        .booking-card {
            position: sticky;
            top: 20px;
            background: white;
            border: 1px solid #ddd;
            border-radius: 15px;
            padding: 25px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
    </style>
</head>
<body>
    <%- include("../partials/navbar.ejs") %>
    
    <div class="room-details-container" id="roomDetails">
        <!-- Content loaded via JavaScript -->
    </div>
    
    <%- include("../partials/footer.ejs") %>
    
    <script>
        async function loadRoomDetails() {
            const urlParams = new URLSearchParams(window.location.search);
            const roomTypeId = urlParams.get('id');
            
            const response = await fetch(`<%= process.env.BACKEND_URL %>/api/public/room-types/${roomTypeId}`);
            const room = await response.json();
            
            const amenities = JSON.parse(room.amenitiesJson || '{"equipment":[],"amenities":[]}');
            
            document.getElementById('roomDetails').innerHTML = `
                <h1>${room.name}</h1>
                
                <div class="room-gallery">
                    <div class="main-image">
                        <img src="${room.images[0]}" alt="${room.name}">
                    </div>
                    ${room.images.slice(1, 3).map(img => `
                        <div class="gallery-image">
                            <img src="${img}" alt="${room.name}">
                        </div>
                    `).join('')}
                </div>
                
                <div class="room-info">
                    <div>
                        <h2>About This Room</h2>
                        <p>${room.description}</p>
                        
                        <h3>Room Features</h3>
                        <div class="amenities-grid">
                            ${amenities.equipment.map(item => `
                                <div class="amenity-item">
                                    <i class="fas fa-check-circle" style="color: #28a745;"></i>
                                    <span>${item}</span>
                                </div>
                            `).join('')}
                            ${amenities.amenities.map(item => `
                                <div class="amenity-item">
                                    <i class="fas fa-check-circle" style="color: #28a745;"></i>
                                    <span>${item}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    
                    <div class="booking-card">
                        <h3>${room.baseRate.toLocaleString()} FCFA</h3>
                        <p style="color: #666; font-size: 14px;">per night</p>
                        
                        <div style="margin: 20px 0;">
                            <p><strong>Max Occupancy:</strong> ${room.capacity} Guests</p>
                        </div>
                        
                        <a href="/BookNow?roomType=${room.id}">
                            <button class="primary-btn" style="width: 100%;">Book Now</button>
                        </a>
                    </div>
                </div>
            `;
        }
        
        document.addEventListener('DOMContentLoaded', loadRoomDetails);
    </script>
</body>
</html>
```

---

## ✅ Testing & Deployment

### Testing Checklist

1. **Backend Testing:**
   - [ ] Run database migration
   - [ ] Test image upload endpoint
   - [ ] Test room type CRUD operations
   - [ ] Verify CORS configuration

2. **Admin Platform Testing:**
   - [ ] Upload multiple images
   - [ ] Reorder images (set featured)
   - [ ] Delete images
   - [ ] Add rich text description
   - [ ] Save room type with all fields

3. **Public Website Testing:**
   - [ ] Room types load dynamically
   - [ ] Images display correctly
   - [ ] Room details page works
   - [ ] Booking integration works

### Deployment Steps

```bash
# 1. Backend
cd /Users/gloriadjonret/Documents/Backend-Hotel
mvn clean install
java -jar target/backend-hotel.jar

# 2. Admin Platform
cd /Users/gloriadjonret/Documents/Admin-platform
npm install
npm start

# 3. Public Website
cd "/Users/gloriadjonret/Documents/Hotel_process 2"
npm install
npm start
```

---

## 🎯 Key Features Implemented

✅ **Multi-image upload** with drag & drop  
✅ **Image gallery management** (add, delete, reorder)  
✅ **Featured image selection**  
✅ **Rich text description editor**  
✅ **Real-time preview**  
✅ **Dynamic public website updates**  
✅ **Image carousel on homepage**  
✅ **Detailed room pages**  
✅ **Responsive design**  

---

## 📞 Support

For questions or issues, refer to:
- Backend API: `http://localhost:8080/swagger-ui.html`
- Admin Platform: `http://localhost:3000`
- Public Website: `http://localhost:5000`

---

**Created:** October 2025  
**Version:** 1.0.0
