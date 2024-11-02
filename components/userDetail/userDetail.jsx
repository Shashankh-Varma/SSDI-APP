import React from 'react';
import { Box, Button, TextField, Typography } from '@mui/material';
import axios from 'axios';
import './userDetail.css';

class UserDetail extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            user: undefined,
        };
    }

    componentDidMount() {
        const { userId } = this.props.match.params;
        this.handleUserChange(userId);
    }

    componentDidUpdate(prevProps) {
        const { userId } = this.props.match.params;
        if (prevProps.match.params.userId !== userId) {
            this.handleUserChange(userId);
        }
    }

    handleUserChange = (userId) => {
        axios.get(`/user/${userId}`)
            .then((response) => {
                const user = response.data;
                this.setState({ user });
                if (user.first_name && user.last_name) {
                    const mainContent = `User Details for ${user.first_name} ${user.last_name}`;
                    if (this.props.changeMainContent) {
                        this.props.changeMainContent(mainContent);
                    }
                }
            })
            .catch((error) => {
                console.error('Error fetching user details:', error);
            });
    };

    render() {
        const { user } = this.state;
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
            </div>
        ) : (
            <Typography variant="body1" align="center">
                Loading user details...
            </Typography>
        );
    }
}

export default UserDetail;
