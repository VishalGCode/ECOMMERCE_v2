import { useState } from 'react';
import { FiUser, FiMail, FiPhone, FiMapPin, FiLock, FiEdit2, FiTrash2, FiPlus } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { usersAPI } from '../../services/api';
import toast from 'react-hot-toast';
import './Profile.css';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [addressForm, setAddressForm] = useState({ label: 'Home', street: '', city: '', state: '', zipCode: '', country: 'US', isDefault: false });
  const [showAddressForm, setShowAddressForm] = useState(false);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await usersAPI.updateProfile(form);
      updateUser(data.data.user);
      setEditing(false);
      toast.success('Profile updated!');
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return toast.error('Passwords do not match');
    }
    try {
      await usersAPI.changePassword({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const { data } = await usersAPI.addAddress(addressForm);
      updateUser({ ...user, addresses: data.data.addresses });
      setShowAddressForm(false);
      setAddressForm({ label: 'Home', street: '', city: '', state: '', zipCode: '', country: 'US', isDefault: false });
      toast.success('Address added!');
    } catch (error) {
      toast.error('Failed to add address');
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      const { data } = await usersAPI.deleteAddress(id);
      updateUser({ ...user, addresses: data.data.addresses });
      toast.success('Address removed');
    } catch (error) {
      toast.error('Failed to remove address');
    }
  };

  return (
    <div className="profile-page">
      <div className="container">
        <h1 className="page-title">My Profile</h1>
        <div className="profile-layout">
          {/* Sidebar */}
          <div className="profile-sidebar glass">
            <div className="profile-avatar">
              {user?.avatar?.url ? <img src={user.avatar.url} alt={user.name} /> :
                <span>{user?.name?.[0]?.toUpperCase()}</span>}
            </div>
            <h3>{user?.name}</h3>
            <p className="profile-email">{user?.email}</p>
            <div className="profile-nav">
              {[{id:'profile',icon:FiUser,label:'Profile'},{id:'addresses',icon:FiMapPin,label:'Addresses'},{id:'security',icon:FiLock,label:'Security'}].map(({id,icon:Icon,label}) => (
                <button key={id} className={`profile-nav-item ${activeTab === id ? 'active' : ''}`} onClick={() => setActiveTab(id)}>
                  <Icon /> {label}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="profile-content">
            {activeTab === 'profile' && (
              <div className="profile-section animate-fade-in">
                <div className="section-header-row">
                  <h2>Personal Information</h2>
                  <button className="btn btn-secondary btn-sm" onClick={() => setEditing(!editing)}>
                    <FiEdit2 /> {editing ? 'Cancel' : 'Edit'}
                  </button>
                </div>
                {editing ? (
                  <form onSubmit={handleUpdateProfile}>
                    <div className="form-group">
                      <label className="form-label">Name</label>
                      <input className="form-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-input" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
                    </div>
                    <button type="submit" className="btn btn-primary">Save Changes</button>
                  </form>
                ) : (
                  <div className="info-grid">
                    <div className="info-item"><FiUser /><div><label>Name</label><p>{user?.name}</p></div></div>
                    <div className="info-item"><FiMail /><div><label>Email</label><p>{user?.email}</p></div></div>
                    <div className="info-item"><FiPhone /><div><label>Phone</label><p>{user?.phone || 'Not set'}</p></div></div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'addresses' && (
              <div className="profile-section animate-fade-in">
                <div className="section-header-row">
                  <h2>Saved Addresses</h2>
                  <button className="btn btn-primary btn-sm" onClick={() => setShowAddressForm(!showAddressForm)}>
                    <FiPlus /> Add Address
                  </button>
                </div>
                {showAddressForm && (
                  <form onSubmit={handleAddAddress} className="address-form glass">
                    <div className="form-grid">
                      <div className="form-group"><label className="form-label">Label</label><input className="form-input" value={addressForm.label} onChange={e => setAddressForm({...addressForm, label: e.target.value})} /></div>
                      <div className="form-group full-width"><label className="form-label">Street</label><input className="form-input" value={addressForm.street} onChange={e => setAddressForm({...addressForm, street: e.target.value})} required /></div>
                      <div className="form-group"><label className="form-label">City</label><input className="form-input" value={addressForm.city} onChange={e => setAddressForm({...addressForm, city: e.target.value})} required /></div>
                      <div className="form-group"><label className="form-label">State</label><input className="form-input" value={addressForm.state} onChange={e => setAddressForm({...addressForm, state: e.target.value})} required /></div>
                      <div className="form-group"><label className="form-label">ZIP Code</label><input className="form-input" value={addressForm.zipCode} onChange={e => setAddressForm({...addressForm, zipCode: e.target.value})} required /></div>
                      <div className="form-group"><label className="form-label">Country</label><input className="form-input" value={addressForm.country} onChange={e => setAddressForm({...addressForm, country: e.target.value})} required /></div>
                    </div>
                    <button type="submit" className="btn btn-primary">Save Address</button>
                  </form>
                )}
                <div className="addresses-grid">
                  {user?.addresses?.map(addr => (
                    <div key={addr._id} className="address-card card">
                      <div className="address-header">
                        <span className="address-label">{addr.label}</span>
                        {addr.isDefault && <span className="badge badge-primary">Default</span>}
                        <button className="btn-delete" onClick={() => handleDeleteAddress(addr._id)}><FiTrash2 /></button>
                      </div>
                      <p>{addr.street}</p>
                      <p>{addr.city}, {addr.state} {addr.zipCode}</p>
                      <p>{addr.country}</p>
                    </div>
                  ))}
                  {(!user?.addresses || user.addresses.length === 0) && <p className="no-data">No addresses saved</p>}
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="profile-section animate-fade-in">
                <h2>Change Password</h2>
                <form onSubmit={handleChangePassword} style={{maxWidth:'400px'}}>
                  <div className="form-group"><label className="form-label">Current Password</label><input type="password" className="form-input" value={passwordForm.currentPassword} onChange={e => setPasswordForm({...passwordForm, currentPassword: e.target.value})} required /></div>
                  <div className="form-group"><label className="form-label">New Password</label><input type="password" className="form-input" value={passwordForm.newPassword} onChange={e => setPasswordForm({...passwordForm, newPassword: e.target.value})} required minLength={6} /></div>
                  <div className="form-group"><label className="form-label">Confirm New Password</label><input type="password" className="form-input" value={passwordForm.confirmPassword} onChange={e => setPasswordForm({...passwordForm, confirmPassword: e.target.value})} required /></div>
                  <button type="submit" className="btn btn-primary">Update Password</button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
