import React from 'react';
import { Link } from 'react-router-dom';
import { Typography, Card, CardContent, CardMedia, List, ListItem, ListItemText } from '@mui/material';
import axios from 'axios';  // Import axios
import './userPhotos.css';

class UserPhotos extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      photos: []
    };
  }

  componentDidMount() {
    this.loadPhotos();
  }

  componentDidUpdate(prevProps) {
    if (this.props.match.params.userId !== prevProps.match.params.userId) {
      this.loadPhotos();
    }
  }

  loadPhotos() {
    const userId = this.props.match.params.userId;

    // Replacing window.models.photoOfUserModel(userId) with axios.get
    axios.get(`/photosOfUser/${userId}`)
      .then((response) => {
        this.setState({ photos: response.data });
      })
      .catch((error) => {
        console.error('Error fetching user photos:', error);
      });
  }

  render() {
    const { photos } = this.state;

    return (
      <div>
        <Typography variant="h4">User Photos</Typography>
        {photos.length === 0 ? (
          <Typography>No photos found for this user.</Typography>
        ) : (
          photos.map((photo) => (
            <Card key={photo._id} className="photo-card">
              <CardMedia
                component="img"
                height="300"
                image={`/images/${photo.file_name}`}
                alt="User Photo"
              />
              <CardContent>
                <Typography variant="body1">
                  <strong>Uploaded on:</strong> {photo.date_time}
                </Typography>
                <Typography variant="h6">Comments:</Typography>
                <List>
                  {photo.comments && photo.comments.length > 0 ? (
                    photo.comments.map((comment) => (
                      <ListItem key={comment._id}>
                        <ListItemText
                          primary={(
                            <>
                              <strong>{comment.date_time}</strong> -{' '}
                              <Link to={`/users/${comment.user._id}`}>
                                {comment.user.first_name} {comment.user.last_name}
                              </Link>
                              : {comment.comment}
                            </>
                          )}
                        />
                      </ListItem>
                    ))
                  ) : (
                    <Typography>No comments available.</Typography>
                  )}
                </List>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    );
  }
}

export default UserPhotos;
