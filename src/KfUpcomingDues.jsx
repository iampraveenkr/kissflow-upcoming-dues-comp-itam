import React, { useEffect, useState,useRef } from 'react';
import { Card, Table, Modal, Button,Space, Tag,Avatar,Tooltip } from 'antd';
import './App.css';
import './index.css';
import EmptyImage from "./noData.svg";
const cardHeadStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  textAlign: 'left',
  fontSize: '13px',
  fontWeight: '600px',
  borderBottom: '1px solid #DDDDDD', // Adding a red color solid border at the bottom
};

// Function to format the date string to "DD Month YYYY" format
const formatDate = (dateString) => {
  if (!dateString) return ''; // Handle empty date strings
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  return new Date(dateString).toLocaleDateString(undefined, options);
};


 
const UpcomingDues = () => {
  const [responseData, setResponseData] = useState([]);
  const [modalData, setModalData] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [totalCount, setTotalCount] = useState(null);
  const [modalPage, setModalPage] = useState(1);
  let kf = window.kf;
   const accountId = kf.account._id;
   const userId = kf.user._id;
   let applicationId = kf.app._id;
   let formName = "Intangible Asset Master";
   let reportName = "Upcoming Renewals Report";
   const allIds = useRef();
   const isIdsFetched = useRef(false);
  const headers = new Headers({
    "X-Access-Key-Id": "Akd0ce21f9-a691-48a2-b662-13b088074886",
    "X-Access-Key-Secret":
      "KLIQwUYLXV5KR0lEzTx1eHVMQL1LUP02waaB9A2x48jwxUuFqc5gw3gWqEr66gABLT4uxC3aweTuCKCrVdlzg",
  });

  const renderEmployeeName = (employeeData) => {
    // Check if employeeData is not defined or if 'Name' is not present
    if (!employeeData) {
      return "-";
    }
  
    // Continue rendering the name and other elements
    let nameData = String(employeeData);
  
    // Add ellipsis and Tooltip for names longer than a certain length
    const maxLength = 9; // Set the maximum length before truncating
  
    if (nameData.length > maxLength) {
      // If the name exceeds the maximum length, truncate it and append ellipsis
      nameData = nameData.substring(0, maxLength) + "...";
    }
  
    return (
      <Space size={[0, 10]} wrap>
        <Tooltip title={employeeData}>
          <Tag
            className="interFont"
            style={{
              padding: "2px 8px",
              fontSize: "12px",
              borderRadius: "20px",
              border: "2px solid #668AC4",
              backgroundColor: "White",
            }}
          >
            <Avatar
              size={18}
              style={{ marginRight: "8px", backgroundColor: "#c8c8f7" }}
            >
              {nameData.charAt(0).toUpperCase()}
            </Avatar>
            {nameData}
          </Tag>
        </Tooltip>
      </Space>
    );
  };
  

  async function fetchIds() {
    let kf = window.kf;
    let fetchKFIds = {
      intangibleDataformId: await kf.app.getVariable("intangible_dataform_id"),
      intangibleReportId: await kf.app.getVariable("upcoming_renewals_report_id"),
    };
    if (Object.values(fetchKFIds).some(value => value === '' || value === null || value === undefined)) {
    try {
      const dataForm_list = kf.api(`/flow/2/${accountId}/form?_application_id=${applicationId}`);
      const dataFormResp = await dataForm_list;
  
      const idStruct = {
        dataFormId: dataFormResp,
      };
  
      const intangibleDataformId = idStruct.dataFormId.find((itm) => itm.Name === formName)._id;
    
      const requests = [
        kf.api(`/flow/2/${accountId}/form/${intangibleDataformId}/report?_application_id=${applicationId}`),
      ];
  
      const [intangible_dataform_list] = await Promise.all(requests);
  
      const disposalResp = await intangible_dataform_list;
  
      const intangibleReportId = disposalResp.find((itm) => itm.Name === reportName)._id;
  
      const fetchedIds = {
        intangibleDataformId: intangibleDataformId,
        intangibleReportId: intangibleReportId,
      };
      kf.app.setVariable({
        "intangible_dataform_id": intangibleDataformId ,
        "upcoming_renewals_report_id": intangibleReportId,
      });
      allIds.current = fetchedIds;
  return fetchedIds;
      //console.log("report id", allIds);
    } catch (error) {
      console.error("Fetch Ids error:", error);
    }
  } else {
    allIds.current = fetchKFIds; 
  }
  };

  const fetchCardData = async () => {
   let kf = window.kf;
   let formId = allIds.current;
      const response = await kf.api(
        `/form-report/2/${accountId}/${formId.intangibleDataformId}/${formId.intangibleReportId}?apply_preference=true&page_number=1&page_size=3&_application_id=${applicationId}`,
        {
          method: "GET",
          headers:{
            "Content-Type": "application/json",
          },
        }
      );

      
        const responseBody = await response;
        const data = responseBody.Data.map((item) => ({
          ...item,
          responsibleName: item[responseBody.Columns.find(
            (col) => col.FieldId === "Responsible_1"
          )?.Id].Name,
          dueDate: item[responseBody.Columns.find(
            (col) => col.FieldId === "Subscription_Renewal_Date_1"
          )?.Id],
          assetName: item[responseBody.Columns.find(
            (col) => col.FieldId === "Asset_Name_1"
          )?.Id],
        }));
        console.log(data);
        setResponseData(data);
    
  };
  const columns = [
    {
      title: 'Due Date',
      dataIndex: 'dueDate',
      key: 'dueDate',
      render: (text) => formatDate(text),
      width: 120
    },
    {
      title: 'Responsible',
      dataIndex: 'responsibleName',
      key: 'responsibleName',
      render: (employeeData, record) => renderEmployeeName(employeeData),
      width: 90
    },
    {
      title: 'Asset Name',
      dataIndex: 'assetName',
      key: 'assetName',
      width: 130,
      render: (text) => {
        const isTruncated = text.length > 15;
        const truncatedText = isTruncated ? `${text.substring(0, 15)}...` : text;
    
        return (
          <div>
            {isTruncated ? (
              <Tooltip title={text} placement="topLeft">
                <p style={{ margin: 0 }}>{truncatedText}</p>
              </Tooltip>
            ) : (
              <p style={{ margin: 0 }}>{text}</p>
            )}
          </div>
        );
      },
    },
  ];

  const fetchTotalCount = async () => {
    let kf = window.kf;
    let formIds = allIds.current;
   
      const response = await kf.api(
        `/form-report/2/${accountId}/${formIds.intangibleDataformId}/${formIds.intangibleReportId}/count?_application_id=${applicationId}`,
        {
          method: "GET",
          headers:{
            "Content-Type": "application/json",
          },
        }
      );
        const responseBody = await response;
        const count = responseBody.Count;
        setTotalCount(count);
    
  };

  useEffect(() => {


    if(isIdsFetched.current === false) {
      fetchIds()
      .then(() => {
          isIdsFetched.current = true;
          fetchTotalCount();
          fetchCardData();
        })
    } else {
    fetchCardData();
    fetchTotalCount();
    }
  }, []);

  const handleViewMoreClick = () => {
  
    kf.app.page.openPopup("Popup_k0u2Vmo3X");
  };

  const emptyText = (
    <div>
      <img src={EmptyImage} style={{ width: '120px', height: '120px' }} alt="Empty" />
      <p
        style={{
          fontSize: '12px',
          color: '#BAC2CB',
          marginTop: '33px'
        }}
      >
        No data available
      </p>
    </div>
  );
  
  return (
    <div className="upcoming-dues-container">
      <div className="cardTitle" style={cardHeadStyle}>
        <p
        style={{
          marginInlineStart: '22px'
        }}
        >UPCOMING DUE DATES</p>
        {totalCount > 3 && <Button style={{ marginRight: '10px' }} onClick={handleViewMoreClick}>View more</Button>}
      </div>
      {/* <div className="separator-line" /> */}
      <Table className="custom-table" dataSource={responseData} showHeader={responseData.length > 0} columns={columns} pagination={false} locale={{ emptyText }} />
    </div>
  );



  // return (
  //   // <div className="App">
  //     <Card className="cardTitle" title={`UPCOMING DUE DATES`} headStyle={cardHeadStyle} extra={totalCount > 3 ? (<Button onClick={handleViewMoreClick}>View more</Button>) : null}>
  //       <Table className="custom-table" dataSource={responseData} showHeader={responseData.length > 0} columns={columns} pagination={false} locale={{ emptyText }} />
  //     </Card>
  //   // </div>
  // );
}


export default UpcomingDues;
