# Event Driven
- Components emit events which (queue1.dispatch('processing')).
- It should update state of the queue, the attached components should listen to this event and change it's state accordingly.
- UI listenes to all events and changes the state of components by adding classes.