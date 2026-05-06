# Oracle Access Manager 14c Password Management System

A comprehensive password management application integrated with Oracle Access Manager 12c that enforces password policies with configurable expiration and warning periods.

## Features

- **76-day Warning System**: Users are prompted to change their password starting from day 76
- **90-day Mandatory Change**: Passwords expire and must be changed after 90 days
- **Oracle Access Manager 12c Integration**: Seamless integration with OAM REST APIs
- **Modern React Frontend**: Clean, responsive UI with Tailwind CSS
- **Secure Backend**: Node.js/Express server with session management
- **Password Strength Validation**: Real-time password strength indicators
- **Flexible Configuration**: Environment-based configuration

## Architecture

### Backend (Node.js/Express)
- **Authentication**: Integration with OAM REST APIs
- **Session Management**: Secure session handling
- **Password Policy Enforcement**: 76-day warning, 90-day expiration
- **Security**: Rate limiting, helmet, CORS protection

### Frontend (React/TypeScript)
- **Login Page**: User authentication interface
- **Password Change Page**: Comprehensive password management
- **Dashboard**: User portal with password status
- **Responsive Design**: Mobile-friendly interface

## Password Policy Timeline

```
Day 0: Password changed
Days 1-75: Normal operation
Days 76-89: Warning period (user can choose to change or continue)
Day 90+: Password expired (forced change required)
```

## Installation

### Prerequisites
- Node.js 16+ 
- Oracle Access Manager 12c
- LDAP identity store (required by OAM)

### Setup

1. **Clone and Install Dependencies**
```bash
npm install
cd client && npm install
```

2. **Environment Configuration**
```bash
cp .env.example .env
```

Edit `.env` with your OAM configuration:
```env
# Oracle Access Manager 12c Configuration
OAM_BASE_URL=https://your-oam-server.com:14100
OAM_USERNAME=admin
OAM_PASSWORD=admin_password
OAM_CERT_PATH=/path/to/oam/certificate.crt

# Application Configuration
APP_PORT=3001
SESSION_SECRET=your_session_secret_here
JWT_SECRET=your_jwt_secret_here

# Password Policy Configuration
PASSWORD_EXPIRY_DAYS=90
PASSWORD_WARNING_DAYS=76
```

3. **Start the Application**
```bash
# Development mode
npm run dev

# Production mode
npm start
```

## Configuration

### Oracle Access Manager Setup

1. **Enable Password Management** in OAM console
2. **Configure REST APIs** for password operations
3. **Set up SSL certificates** for secure communication
4. **Configure password policies** in LDAP identity store

### Password Policy Settings

Configure these in your `.env` file:
- `PASSWORD_EXPIRY_DAYS`: Days until password expires (default: 90)
- `PASSWORD_WARNING_DAYS`: Days to start showing warnings (default: 76)

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout  
- `GET /api/auth/status` - Check authentication status

### Password Management
- `GET /api/password/status` - Get password policy status
- `POST /api/password/change` - Change user password

### Health Check
- `GET /health` - Application health status

## Security Features

- **Rate Limiting**: 100 requests per 15 minutes per IP
- **Session Security**: HTTP-only, secure cookies
- **Input Validation**: Comprehensive form validation
- **Password Strength**: Real-time strength assessment
- **HTTPS Enforcement**: SSL/TLS required for production

## User Experience

### Login Flow
1. User enters credentials
2. System validates with OAM
3. Password policy status checked
4. Redirect based on password status

### Password Change Flow
1. **Warning Period (Days 76-89)**: 
   - User sees warning but can continue
   - Optional password change available
2. **Expired Period (Day 90+)**:
   - Forced password change required
   - Cannot access other features until changed

### Password Strength Requirements
- Minimum 8 characters
- Uppercase letter required
- Lowercase letter required  
- Number required
- Special character required

## Integration with Oracle Access Manager

The application uses OAM's REST API endpoints:

- **Authentication**: `/oam/services/api/v1/users/{username}/validatePassword`
- **Password Policy**: `/oam/services/api/v1/users/{username}/passwordPolicy`
- **Password Change**: `/oam/services/api/v1/users/{username}/changePassword`
- **User Info**: `/oam/services/api/v1/users/{username}`

## Monitoring and Logging

- Application logs to console
- OAM integration errors logged
- Password change events tracked
- Session management monitored

## Troubleshooting

### Common Issues

1. **OAM Connection Failed**
   - Verify OAM server URL and credentials
   - Check SSL certificate configuration
   - Ensure OAM REST APIs are enabled

2. **Password Policy Not Working**
   - Verify LDAP identity store configuration
   - Check password policy settings in OAM
   - Ensure user password timestamps are tracked

3. **Session Issues**
   - Check session secret configuration
   - Verify cookie settings
   - Ensure proper session storage

### Debug Mode

Enable debug logging by setting:
```env
DEBUG=*
```

## Production Deployment

### Security Considerations
- Use HTTPS in production
- Configure proper session secrets
- Enable rate limiting
- Set up monitoring and alerting
- Regular security updates

### Performance Optimization
- Enable gzip compression
- Configure proper caching
- Use load balancer for scaling
- Monitor resource usage

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review Oracle Access Manager documentation
3. Verify OAM configuration
4. Check application logs

---

**Note**: This application requires Oracle Access Manager 12c with an LDAP identity store. Password policies are enforced both by the application and OAM for maximum security.
