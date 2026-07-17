// Simple Avatar generation service using DiceBear API
class AvatarService {
  /**
   * Generate simple avatar URL
   * @param {string} email - User email to use as seed
   * @returns {string} Avatar URL
   */
  generateUserAvatar(email) {
    if (!email) {
      // Generate random seed if no email provided
      email = Math.random().toString(36).substring(2, 15);
    }
    
    // Clean email to use as seed (remove special characters)
    const seed = email.toLowerCase().replace(/[^a-z0-9]/g, '');
    
    return `https://api.dicebear.com/9.x/avataaars/png?seed=${seed}&size=200`;
  }
}

module.exports = new AvatarService();
