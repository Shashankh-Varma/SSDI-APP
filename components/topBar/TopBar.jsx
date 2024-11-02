import React, { useState, useEffect, useRef } from 'react';
import { AppBar, Toolbar, Typography, Button, Divider, Box, Snackbar, Alert } from '@mui/material';
import axios from 'axios';
import { useLocation } from 'react-router-dom';
import './TopBar.css';

const TopBar = ({ isLoggedIn, user, onLogout, mainContent }) => {
    const [version, setVersion] = useState('');
    const [photoUploadShow, setPhotoUploadShow] = useState(false);
    const [photoUploadError, setPhotoUploadError] = useState(false);
    const [photoUploadSuccess, setPhotoUploadSuccess] = useState(false);
    const location = useLocation();
    const uploadInput = useRef(null);

    useEffect(() => {
        const fetchVersion = async () => {
            try {
                const response = await axios.get('/test/info');
                setVersion(response.data.version);
            } catch (err) {
                console.error('Error fetching version number:', err);
            }
        };
        fetchVersion();
    }, [location]);

    const handleLogout = async () => {
        try {
            await axios.post('/admin/logout');
            onLogout();  // Clear user data on logout
        } catch (error) {
            console.error("Error during logout:", error);
            onLogout();
        }
    };

    const handleNewPhoto = async (e) => {
        e.preventDefault();
        if (uploadInput.current && uploadInput.current.files.length > 0) {
            const formData = new FormData();
            formData.append('uploadedphoto', uploadInput.current.files[0]);
            try {
                await axios.post('/photos/new', formData);
                setPhotoUploadShow(true);
                setPhotoUploadError(false);
                setPhotoUploadSuccess(true);
            } catch (error) {
                console.error("Error uploading photo:", error);
                setPhotoUploadShow(true);
                setPhotoUploadError(true);
                setPhotoUploadSuccess(false);
            }
        }
    };

    const handleCloseSnackbar = () => {
        setPhotoUploadShow(false);
    };

    return (
        <AppBar className="topbar-appBar" position="fixed">
            <Toolbar>
                <Typography variant="h5" sx={{ flexGrow: 0 }} color="inherit">
                    {isLoggedIn && user ? (
                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                width: 'fit-content',
                                '& svg': { m: 1.5 },
                                '& hr': { mx: 0.5 },
                            }}
                        >
                            <span>{"Hi " + user.first_name}</span>
                            <Divider orientation="vertical" flexItem />
                            <Button variant="contained" onClick={handleLogout}>Logout</Button>
                            <Divider orientation="vertical" flexItem />
                            <Button component="label" variant="contained">
                                Add Photo
                                <input
                                    type="file"
                                    accept="image/*"
                                    hidden
                                    ref={uploadInput}
                                    onChange={handleNewPhoto}
                                />
                            </Button>
                            <Snackbar 
                                anchorOrigin={{ vertical: 'top', horizontal: 'left' }} 
                                open={photoUploadShow} 
                                autoHideDuration={6000} 
                                onClose={handleCloseSnackbar}
                            >
                                {photoUploadShow ? (
                                    <Alert 
                                        onClose={handleCloseSnackbar} 
                                        severity={photoUploadSuccess ? "success" : "error"} 
                                        sx={{ width: '100%' }}
                                    >
                                        {photoUploadSuccess ? "Photo Uploaded" : "Error Uploading Photo"}
                                    </Alert>
                                ) : null}
                            </Snackbar>
                        </Box>
                    ) : (
                        "Please Login"
                    )}
                </Typography>
                <Typography variant="h5" sx={{ flexGrow: 1 }} color="inherit" align="center">
                    {mainContent}
                </Typography>
                <Typography variant="h5" sx={{ flexGrow: 0 }} color="inherit">
                    Version: {version || 'Loading...'}
                </Typography>
            </Toolbar>
        </AppBar>
    );
};

export default TopBar;
