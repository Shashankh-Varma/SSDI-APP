import React from 'react';
import { Box, Button, TextField, Typography } from '@mui/material';
import axios from 'axios';
import './userDetail.css';

class UserDetail extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            user: undefined,
            mostRecentPhoto: undefined,
            mostCommentedPhoto: undefined,
        };
        this._isMounted = false; // Track if the component is mounted
    }

    componentDidMount() {
        this._isMounted = true;
        const { userId } = this.props.match.params;
        this.handleUserChange(userId);
    }

    componentDidUpdate(prevProps) {
        const { userId } = this.props.match.params;
        if (prevProps.match.params.userId !== userId) {
            this.handleUserChange(userId);
        }
    }

    componentWillUnmount() {
        this._isMounted = false; // Set to false when the component unmounts
    }

    handleUserChange = (userId) => {
        axios.get(`/user/${userId}`)
            .then((response) => {
                if (this._isMounted) {
                    const user = response.data;
                    this.setState({ user });
                    if (user.first_name && user.last_name) {
                        const mainContent = `User Details for ${user.first_name} ${user.last_name}`;
                        if (this.props.changeMainContent) {
                            this.props.changeMainContent(mainContent);
                        }
                    }

                    // Fetch most recent and most commented photos
                    axios.get(`/photosOfUser/${userId}`)
                        .then((photoResponse) => {
                            if (this._isMounted) {
                                const photos = photoResponse.data;
                                if (photos.length > 0) {
                                    const mostRecentPhoto = photos[photos.length - 1];
                                    const mostCommentedPhoto = photos.reduce((maxPhoto, photo) => {
                                        return photo.comments.length > maxPhoto.comments.length 
                                            ? photo 
                                            : maxPhoto;
                                    }, photos[0]);
                                    this.setState({ mostRecentPhoto, mostCommentedPhoto });
                                }
                            }
                        })
                        .catch((error) => {
                            if (this._isMounted) {
                                console.error('Error fetching photos:', error);
                            }
                        });
                }
            })
            .catch((error) => {
                if (this._isMounted) {
                    console.error('Error fetching user details:', error);
                }
            });
    };

    render() {
        const { user, mostRecentPhoto, mostCommentedPhoto } = this.state;
        return user ? (
            <div className="user-detail-container">
                <Typography variant="h4" gutterBottom>
                    {user.first_name} {user.last_name}
                </Typography>
                <Button
                    variant="contained"
                    color="primary"
                    href={`#/photos/${user._id}`}
                    style={{ marginBottom: '1rem' }}
                >
                    View Photos
                </Button>
                <Box component="form" noValidate autoComplete="off">
                    <TextField
                        label="First Name"
                        variant="outlined"
                        fullWidth
                        margin="normal"
                        disabled
                        value={user.first_name}
                    />
                    <TextField
                        label="Last Name"
                        variant="outlined"
                        fullWidth
                        margin="normal"
                        disabled
                        value={user.last_name}
                    />
                    <TextField
                        label="Location"
                        variant="outlined"
                        fullWidth
                        margin="normal"
                        disabled
                        value={user.location || 'N/A'}
                    />
                    <TextField
                        label="Occupation"
                        variant="outlined"
                        fullWidth
                        margin="normal"
                        disabled
                        value={user.occupation || 'N/A'}
                    />
                    <TextField
                        label="Description"
                        variant="outlined"
                        fullWidth
                        margin="normal"
                        multiline
                        rows={4}
                        disabled
                        value={user.description || 'N/A'}
                    />
                </Box>
                
                {/* Most Recent Photo */}
                {mostRecentPhoto && (
                    <div className="recent-photo-section">
                        <Typography variant="h6" gutterBottom>Most Recent Photo</Typography>
                        <a href={`#/photos/${user._id}?highlight=${mostRecentPhoto._id}`}>
                            <img
                                src={`/images/${mostRecentPhoto.file_name}`}
                                alt="Most Recent"
                                className="thumbnail"
                                style={{ maxWidth: '500px', maxHeight: '500px', objectFit: 'cover' }}
                            />
                        </a>
                        <Typography variant="body2">
                            Uploaded on: {new Date(mostRecentPhoto.date_time).toLocaleDateString()}
                        </Typography>
                    </div>
                )}

                {/* Most Commented Photo */}
                {mostCommentedPhoto && (
                    <div className="most-commented-photo-section">
                        <Typography variant="h6" gutterBottom>Photo with Most Comments</Typography>
                        <a href={`#/photos/${user._id}?highlight=${mostCommentedPhoto._id}`}>
                            <img
                                src={`/images/${mostCommentedPhoto.file_name}`}
                                alt="Most Commented"
                                className="thumbnail"
                                style={{ maxWidth: '500px', maxHeight: '500px', objectFit: 'cover' }}
                            />
                        </a>
                        <Typography variant="body2">
                            Comments: {mostCommentedPhoto.comments.length}
                        </Typography>
                    </div>
                )}
            </div>
        ) : (
            <Typography variant="body1" align="center">
                Loading user details...
            </Typography>
        );
    }
}

export default UserDetail;
