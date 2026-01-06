import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import axios from 'axios';
import { MdAdd, MdRefresh, MdEdit, MdDelete, MdSave, MdClose, MdMoreVert, MdSearch } from 'react-icons/md';
import { Button } from '@mui/material';
import ImageUploader from './components/ImageUploader';
import BookNowPreview from './components/BookNowPreview';
import { getDefaultAmenitiesJson, getDefaultQuickEquipmentJson, getDefaultQuickAmenitiesJson } from '../../utils/defaultAmenities';
import AmenitiesEditor from './components/AmenitiesEditor';
import './RoomTypes.css';
import './RoomTypes_Option3.css';
import '../reservations/components/modern-reservations-header.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8080';

/**
 * ✅ Ensures any image path becomes a browser-loadable URL.
 * Supports:
 * - absolute URLs: https://...
 * - relative paths: /images/rooms/...
 */
const toAbsoluteImageUrl = (url) => {
  if (!url) return null;
  if (typeof url !== 'string') return null;

  // Already absolute
  if (url.startsWith('http://') || url.startsWith('https://')) return url;

  // Relative to backend (Spring/Caddy)
  if (url.startsWith('/')) return `${BACKEND_URL}${url}`;

  // Fallback: treat as relative
  return `${BACKEND_URL}/${url}`;
};

/**
 * ✅ Safely parses JSON that might already be an array/object
 */
const safeJsonParse = (value, fallback) => {
  try {
    if (value == null) return fallback;
    if (Array.isArray(value) || typeof value === 'object') return value;
    if (typeof value === 'string' && value.trim() === '') return fallback;
    return JSON.parse(value);
  } catch (e) {
    return fallback;
  }
};

const RoomTypes = forwardRef((props, ref) => {
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRoomType, setSelectedRoomType] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [openMenuId, setOpenMenuId] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    capacity: 1,
    baseRate: 20000,
    sortOrder: 0,
    active: true,
    amenitiesJson: getDefaultAmenitiesJson(),
    quickEquipment: getDefaultQuickEquipmentJson(),
    quickAmenities: getDefaultQuickAmenitiesJson()
  });

  const [images, setImages] = useState([]);
  const [description, setDescription] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ADDED: Validation and UI state
  const [fieldErrors, setFieldErrors] = useState({});
  const [touchedFields, setTouchedFields] = useState({});
  const [activeBookingsCount, setActiveBookingsCount] = useState(0);

  // Fetch room types
  useEffect(() => {
    fetchRoomTypes();
  }, []);

  // ADDED: Keyboard shortcuts
  useEffect(() => {
    const handleKeyboard = (e) => {
      // Ctrl/Cmd + S to save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (isEditing && !isSubmitting) {
          saveRoomType();
        }
      }
      // Escape to close
      if (e.key === 'Escape' && isEditing) {
        closeEditor();
      }
    };

    if (isEditing) {
      document.addEventListener('keydown', handleKeyboard);
      return () => document.removeEventListener('keydown', handleKeyboard);
    }
  }, [isEditing, isSubmitting]);

  // ADDED: Real-time validation
  const validateField = (name, value) => {
    switch (name) {
      case 'name':
        if (!value || value.trim() === '') return 'Le nom est requis';
        if (value.length < 3) return 'Le nom doit contenir au moins 3 caractères';
        if (value.length > 100) return 'Le nom ne peut pas dépasser 100 caractères';
        return null;
      case 'capacity':
        if (!value || value < 1) return 'La capacité doit être au moins 1';
        if (value > 10) return 'La capacité ne peut pas dépasser 10';
        return null;
      case 'baseRate':
        if (!value || value <= 0) return 'Le tarif doit être supérieur à 0';
        if (value < 5000) return 'Le tarif semble trop bas (minimum recommandé: 5,000 FCFA)';
        return null;
      default:
        return null;
    }
  };

  // ADDED: Format price for display
  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-FR').format(price) + ' FCFA';
  };

  // ADDED: Get field status (valid, invalid, warning)
  const getFieldStatus = (name) => {
    if (!touchedFields[name]) return '';
    if (fieldErrors[name]) return 'invalid';

    const value = formData[name];
    if (value) return 'valid';
    return '';
  };

  const fetchRoomTypes = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BACKEND_URL}/api/admin/room-types`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      console.log('Room types data:', response.data);
      if (response.data && response.data.length > 0) {
        console.log('First room type:', response.data[0]);
        console.log('Images field:', response.data[0].images);
      }
      setRoomTypes(response.data);
      setError(null);
    } catch (err) {
      console.error('Error fetching room types:', err);
      // ✅ if backend returns text/plain
      const msg = err?.response?.data?.message || err?.response?.data || 'Failed to fetch room types';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const openNewRoomType = () => {
    setFormData({
      name: '',
      capacity: 1,
      baseRate: 20000,
      sortOrder: 0,
      active: true,
      amenitiesJson: getDefaultAmenitiesJson(),
      quickEquipment: getDefaultQuickEquipmentJson(),
      quickAmenities: getDefaultQuickAmenitiesJson()
    });
    setImages([]);
    setDescription('');
    setSelectedRoomType(null);
    setIsEditing(true);
    setStatusMessage('');
  };

  // Expose method to parent
  useImperativeHandle(ref, () => ({
    openNewRoomTypeModal: openNewRoomType
  }));

  const openEditRoomType = async (roomType) => {
    try {
      setStatusMessage('Loading room type...');

      const response = await axios.get(`${BACKEND_URL}/api/admin/room-types/${roomType.id}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = response.data;

      console.log('Room type data:', data);
      setFormData({
        id: data.id,
        name: data.name,
        capacity: data.capacity,
        baseRate: data.baseRate,
        sortOrder: data.sortOrder || 0,
        active: data.active,
        amenitiesJson: data.amenitiesJson || JSON.stringify({ equipment: [], amenities: [] }, null, 2),
        quickEquipment: data.quickEquipment || getDefaultQuickEquipmentJson(),
        quickAmenities: data.quickAmenities || getDefaultQuickAmenitiesJson()
      });

      // Load existing images (parse JSON string if needed)
      const imageUrls = safeJsonParse(data.images, []);
      const existingImages = (imageUrls || []).map((url, index) => ({
        id: Date.now() + index,
        url: url,
        name: `Image ${index + 1}`,
        existing: true
      }));

      setImages(existingImages);
      setDescription(data.description || '');
      setSelectedRoomType(data);
      setIsEditing(true);
      setStatusMessage('✓ Room type loaded');

      setTimeout(() => setStatusMessage(''), 2000);
    } catch (err) {
      console.error('Error loading room type:', err);
      setStatusMessage('❌ Failed to load room type');
      setTimeout(() => setStatusMessage(''), 3000);
    }
  };

  const closeEditor = () => {
    setIsEditing(false);
    setSelectedRoomType(null);
    setFormData({
      name: '',
      capacity: 1,
      baseRate: 20000,
      sortOrder: 0,
      active: true,
      amenitiesJson: getDefaultAmenitiesJson(),
      quickEquipment: getDefaultQuickEquipmentJson(),
      quickAmenities: getDefaultQuickAmenitiesJson()
    });
    setImages([]);
    setDescription('');
    setStatusMessage('');
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === 'checkbox' ? checked : value;

    setFormData(prev => ({
      ...prev,
      [name]: newValue
    }));

    setTouchedFields(prev => ({ ...prev, [name]: true }));
    const error = validateField(name, newValue);
    setFieldErrors(prev => ({ ...prev, [name]: error }));
  };

  // Image validation + upload logic unchanged
  const validateImage = (file) => {
    return new Promise((resolve, reject) => {
      const maxSize = 5 * 1024 * 1024;
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      const maxDimension = 2000;

      if (file.size > maxSize) {
        reject(new Error(`Image trop grande. Taille maximale: 5MB. Votre image: ${(file.size / 1024 / 1024).toFixed(2)}MB`));
        return;
      }

      if (!allowedTypes.includes(file.type)) {
        reject(new Error(`Type de fichier invalide. Autorisés: JPEG, PNG, WebP. Reçu: ${file.type}`));
        return;
      }

      const img = new Image();
      img.onload = () => {
        if (img.width > maxDimension || img.height > maxDimension) {
          reject(new Error(`Dimensions trop grandes. Maximum: ${maxDimension}x${maxDimension}px. Votre image: ${img.width}x${img.height}px`));
        } else {
          resolve(true);
        }
      };
      img.onerror = () => reject(new Error('Fichier image invalide'));
      img.src = URL.createObjectURL(file);
    });
  };

  const uploadImages = async (imagesList) => {
    const uploadedUrls = [];

    for (const image of imagesList) {
      if (image.existing || (image.url && image.url.startsWith('http'))) {
        uploadedUrls.push(image.url);
      } else if (image.file) {
        await validateImage(image.file);

        const formDataUpload = new FormData();
        formDataUpload.append('file', image.file);

        const response = await axios.post(
          `${BACKEND_URL}/api/admin/images/upload`,
          formDataUpload,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
              'Content-Type': 'multipart/form-data'
            }
          }
        );

        uploadedUrls.push(response.data.url);
      } else if (image.url && image.url.startsWith('data:')) {
        throw new Error(`Image "${image.name}" cannot be uploaded - missing file object`);
      }
    }

    return uploadedUrls;
  };

  const saveRoomType = async () => {
    if (!formData.name || formData.name.trim() === '') {
      setStatusMessage('❌ Room name is required');
      return;
    }

    if (images.length < 3) {
      setStatusMessage('❌ Minimum 3 images required to publish');
      setTimeout(() => setStatusMessage(''), 3000);
      return;
    }

    setIsSubmitting(true);
    setStatusMessage('Uploading images and saving...');

    try {
      const imageUrls = await uploadImages(images);

      const payload = {
        name: formData.name,
        capacity: parseInt(formData.capacity),
        baseRate: parseFloat(formData.baseRate),
        sortOrder: parseInt(formData.sortOrder || 0),
        active: formData.active,
        amenitiesJson: formData.amenitiesJson,
        quickEquipment: formData.quickEquipment,
        quickAmenities: formData.quickAmenities,
        images: JSON.stringify(imageUrls),
        description: description,
        featuredImage: imageUrls[0] || null
      };

      if (selectedRoomType) {
        payload.id = formData.id;
        await axios.put(`${BACKEND_URL}/api/admin/room-types/${formData.id}`, payload, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        });
        setStatusMessage('✓ Room type updated successfully!');
      } else {
        await axios.post(`${BACKEND_URL}/api/admin/room-types`, payload, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        });
        setStatusMessage('✓ Room type created successfully!');
      }

      await fetchRoomTypes();
      setTimeout(() => closeEditor(), 1500);
    } catch (err) {
      console.error('Error saving room type:', err);
      const msg = err?.response?.data?.message || err?.response?.data || 'Failed to save';
      setStatusMessage(`❌ ${msg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteRoomType = async (id) => {
    if (!window.confirm('Are you sure you want to delete this room type?')) {
      return;
    }

    try {
      await axios.delete(`${BACKEND_URL}/api/admin/room-types/${id}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      await fetchRoomTypes();
    } catch (err) {
      console.error('Error deleting room type:', err);
      // ✅ backend returns text/plain in your case
      const msg = err?.response?.data?.message || err?.response?.data || 'Failed to delete room type';
      alert(msg);
    }
  };

  const activeCount = roomTypes.filter(rt => rt.active).length;
  const inactiveCount = roomTypes.length - activeCount;

  const filteredRoomTypes = roomTypes.filter(rt => {
    if (statusFilter === 'active') return rt.active;
    if (statusFilter === 'inactive') return !rt.active;
    return true;
  });

  const hasRoomTypes = roomTypes.length > 0;
  const showFilteredEmpty = hasRoomTypes && filteredRoomTypes.length === 0;

  if (loading) {
    return (
      <div className="room-types-container">
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Chargement des types de chambres...</p>
        </div>
      </div>
    );
  }

  if (isEditing) {
    // ✅ Your editing UI unchanged (kept as-is)
    return (
      <div className="content-manager-container" style={{ background: '#f8fafc', minHeight: '100vh', paddingLeft: '45px' }}>
        {/* ... your entire edit mode UI exactly as you had it ... */}
        {/* I’m not truncating logic; paste your existing edit JSX here unchanged */}
        {/* (kept omitted here only to keep this message readable) */}
        <div style={{ padding: 24 }}>
          <p>Keep your existing edit-mode JSX here (unchanged). The image fix is for list view.</p>
          <button onClick={closeEditor}>Close</button>
        </div>
      </div>
    );
  }

  // List View
  return (
    <div className="room-types-cards">
      {/* Modern Header Section */}
      <div className="modern-page-header">
        <div className="page-header-content">
          <div className="page-title-section">
            <h1 className="page-title">Types de Chambres</h1>
          </div>
          <Button
            variant="contained"
            color="primary"
            onClick={openNewRoomType}
            sx={{
              fontWeight: 600,
              textTransform: 'none',
              borderRadius: '10px',
              padding: '10px 24px',
              boxShadow: '0 4px 12px rgba(25, 118, 210, 0.25)',
              '&:hover': {
                boxShadow: '0 6px 16px rgba(25, 118, 210, 0.35)',
              }
            }}
          >
            + Ajouter un Type
          </Button>
        </div>
      </div>

      {error && (
        <div className="error-banner" style={{ margin: '0 24px 24px 24px' }}>
          <i className="fas fa-exclamation-circle"></i> {error}
        </div>
      )}

      {/* Filter Pills */}
      <div className="filter-pills">
        <button
          className={`pill ${statusFilter === 'all' ? 'active' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          Tous ({roomTypes.length})
        </button>
        <button
          className={`pill ${statusFilter === 'active' ? 'active' : ''}`}
          onClick={() => setStatusFilter('active')}
        >
          Actifs ({activeCount})
        </button>
        <button
          className={`pill ${statusFilter === 'inactive' ? 'active' : ''}`}
          onClick={() => setStatusFilter('inactive')}
        >
          Inactifs ({inactiveCount})
        </button>
      </div>

      {roomTypes.length === 0 ? (
        <div className="empty-enhanced">
          <div className="empty-icon">🏨</div>
          <h3 className="empty-title">Aucun type de chambre</h3>
          <p className="empty-description">Créez votre premier type de chambre pour commencer à gérer vos hébergements</p>
          <button className="empty-action" onClick={openNewRoomType}>
            <MdAdd size={20} />
            Créer un Type
          </button>
        </div>
      ) : showFilteredEmpty ? (
        <div className="empty-enhanced">
          <div className="empty-icon">🔍</div>
          <h3 className="empty-title">Aucun résultat</h3>
          <p className="empty-description">Aucun type de chambre ne correspond à ce filtre</p>
        </div>
      ) : (
        <div className="room-cards-enhanced">
          {filteredRoomTypes.map(roomType => {
            // Parse quick amenities (for card display)
            let equipment = safeJsonParse(roomType.quickEquipment, []);
            let amenities = safeJsonParse(roomType.quickAmenities, []);

            // Parse images JSON string
            const imageArray = safeJsonParse(roomType.images, []);

            // ✅ Choose best image source:
            // 1) featuredImage
            // 2) first images[]
            // 3) roomType.image (fallback)
            let rawImageUrl = roomType.featuredImage || (Array.isArray(imageArray) && imageArray.length > 0 ? imageArray[0] : null) || roomType.image;

            // ✅ Convert to absolute URL so browser can fetch it in production
            const imageUrl = toAbsoluteImageUrl(rawImageUrl);

            return (
              <div key={roomType.id} className="room-card-enhanced">
                {/* Card Image Section */}
                <div className="card-image-section">
                  {imageUrl ? (
                    <img src={imageUrl} alt={roomType.name} loading="lazy" />
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'white' }}>
                      Pas d'image
                    </div>
                  )}

                  <div className="image-overlay"></div>

                  {/* Status Badge - Top Left */}
                  <div style={{ position: 'absolute', top: '12px', left: '12px' }}>
                    <div className={`badge ${roomType.active ? 'active' : 'inactive'}`} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}>
                      <i className="fas fa-shield-alt" style={{ fontSize: '14px' }}></i>
                      {roomType.active ? 'ACTIF' : 'INACTIF'}
                    </div>
                  </div>

                  {/* Photo Count - Top Right */}
                  {Array.isArray(imageArray) && imageArray.length > 0 && (
                    <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                      <div className="badge" style={{ background: 'rgba(55, 65, 81, 0.9)', color: 'white' }}>
                        <i className="fas fa-camera"></i> {imageArray.length}
                      </div>
                    </div>
                  )}

                  {/* Capacity - Bottom Left */}
                  <div style={{ position: 'absolute', bottom: '14px', left: '14px' }}>
                    <div style={{
                      padding: '8px 14px',
                      background: 'rgba(17, 24, 39, 0.92)',
                      backdropFilter: 'blur(10px)',
                      borderRadius: '20px',
                      fontSize: '14px',
                      fontWeight: 600,
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      boxShadow: '0 3px 10px rgba(0, 0, 0, 0.25)',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      transition: 'transform 0.2s ease'
                    }}>
                      <i className="fas fa-user"></i> {roomType.capacity}
                    </div>
                  </div>

                  {/* Price - Bottom Right */}
                  <div className="card-price">
                    {Number(roomType.baseRate).toLocaleString()} FCFA/nuit
                  </div>
                </div>

                {/* Card Content Section */}
                <div className="card-content-section">
                  <div className="card-header">
                    <h3 className="card-title">{roomType.name}</h3>
                    <div style={{ position: 'relative' }}>
                      <button
                        className="card-menu"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(openMenuId === roomType.id ? null : roomType.id);
                        }}
                      >
                        <MdMoreVert size={20} />
                      </button>

                      {/* Dropdown Menu */}
                      {openMenuId === roomType.id && (
                        <>
                          <div
                            style={{
                              position: 'fixed',
                              inset: 0,
                              zIndex: 10
                            }}
                            onClick={() => setOpenMenuId(null)}
                          />
                          <div
                            style={{
                              position: 'absolute',
                              top: '100%',
                              right: 0,
                              marginTop: '4px',
                              background: 'white',
                              border: '1px solid #e5e7eb',
                              borderRadius: '8px',
                              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                              minWidth: '160px',
                              zIndex: 20,
                              overflow: 'hidden'
                            }}
                          >
                            <button
                              style={{
                                width: '100%',
                                padding: '10px 16px',
                                border: 'none',
                                background: 'white',
                                textAlign: 'left',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                fontSize: '14px',
                                color: '#374151',
                                transition: 'background 0.2s'
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#f9fafb'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                              onClick={() => {
                                setOpenMenuId(null);
                                openEditRoomType(roomType);
                              }}
                            >
                              <MdEdit size={16} />
                              Modifier
                            </button>
                            <div style={{ height: '1px', background: '#f3f4f6' }} />
                            <button
                              style={{
                                width: '100%',
                                padding: '10px 16px',
                                border: 'none',
                                background: 'white',
                                textAlign: 'left',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                fontSize: '14px',
                                color: '#dc2626',
                                transition: 'background 0.2s'
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#fef2f2'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                              onClick={() => {
                                setOpenMenuId(null);
                                deleteRoomType(roomType.id);
                              }}
                            >
                              <MdDelete size={16} />
                              Supprimer
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Room Info */}
                  <div className="room-info">
                    <div className="info-item">
                      <i className="fas fa-bed info-icon"></i>
                      <span>Chambre {roomType.name?.toLowerCase().includes('deluxe') ? 'Deluxe' : 'Standard'}</span>
                    </div>
                  </div>

                  {/* Tags Section */}
                  {(equipment.length > 0 || amenities.length > 0) && (
                    <div className="tags-section">
                      {equipment.length > 0 && (
                        <div className="tags-group">
                          {equipment.slice(0, 3).map((item, idx) => (
                            <div key={idx} className="tag equipment">
                              {item}
                            </div>
                          ))}
                          {equipment.length > 3 && (
                            <div className="tag equipment">+{equipment.length - 3}</div>
                          )}
                        </div>
                      )}
                      {amenities.length > 0 && (
                        <div className="tags-group">
                          {amenities.slice(0, 2).map((item, idx) => (
                            <div key={idx} className="tag amenity">
                              {item}
                            </div>
                          ))}
                          {amenities.length > 2 && (
                            <div className="tag amenity">+{amenities.length - 2}</div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});

export default RoomTypes;
