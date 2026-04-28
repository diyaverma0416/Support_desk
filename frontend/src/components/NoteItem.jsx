function NoteItem({ note }) {
  return (
    <div className={note.isStaff ? 'note note-staff' : 'note'}>
      <h4>
        Note from {note.isStaff ? <span>IT Staff</span> : <span>Employee</span>}
      </h4>
      <p>{note.text}</p>
      <div className='note-date'>
        {new Date(note.createdAt).toLocaleString('en-US')}
      </div>
    </div>
  )
}

export default NoteItem
